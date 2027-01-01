import 'reflect-metadata';
import * as x509 from '@peculiar/x509';
import { constants, createHash, createSign, generateKeyPairSync, KeyObject, webcrypto } from 'node:crypto';

// A software FIDO2 authenticator. It emits real CBOR, COSE keys and signatures, so tests run
// against the real @simplewebauthn/server rather than a mock of its return shape.

x509.cryptoProvider.set(webcrypto as Crypto);

type Cbor = number | string | Uint8Array | Cbor[] | Map<number | string, Cbor>;

function head(major: number, n: number): Buffer {
  if (n < 24) return Buffer.from([(major << 5) | n]);
  if (n < 256) return Buffer.from([(major << 5) | 24, n]);
  return Buffer.from([(major << 5) | 25, n >> 8, n & 0xff]);
}

function cbor(value: Cbor): Buffer {
  if (typeof value === 'number') return value >= 0 ? head(0, value) : head(1, -1 - value);
  if (typeof value === 'string') {
    const text = Buffer.from(value);
    return Buffer.concat([head(3, text.length), text]);
  }
  if (value instanceof Uint8Array) return Buffer.concat([head(2, value.length), value]);
  if (Array.isArray(value)) return Buffer.concat([head(4, value.length), ...value.map(cbor)]);
  return Buffer.concat([
    head(5, value.size),
    ...[...value].flatMap(([k, v]) => [cbor(k), cbor(v)]),
  ]);
}

const sha256 = (data: Uint8Array | string) => createHash('sha256').update(data).digest();
const b64url = (data: Uint8Array | string) => Buffer.from(data).toString('base64url');
const EC = { name: 'ECDSA', namedCurve: 'P-256', hash: 'SHA-256' };
const AAGUID_EXTENSION = '1.3.6.1.4.1.45724.1.1.4';

export interface AttestationCa {
  rootPem: string;
  issue(aaguid: string): Promise<{ der: Uint8Array; key: KeyObject }>;
}

export async function createAttestationCa(): Promise<AttestationCa> {
  const window = { notBefore: new Date(Date.now() - 60_000), notAfter: new Date(Date.now() + 3_600_000) };
  const rootKeys = await webcrypto.subtle.generateKey(EC, true, ['sign', 'verify']);
  const root = await x509.X509CertificateGenerator.createSelfSigned({
    name: 'CN=Test Attestation Root',
    keys: rootKeys,
    signingAlgorithm: EC,
    extensions: [new x509.BasicConstraintsExtension(true)],
    ...window,
  });
  return {
    rootPem: root.toString('pem'),
    async issue(aaguid) {
      const keys = await webcrypto.subtle.generateKey(EC, true, ['sign', 'verify']);
      const leaf = await x509.X509CertificateGenerator.create({
        subject: 'C=EE, O=Test Vendor, OU=Authenticator Attestation, CN=Test Key',
        issuer: root.subject,
        publicKey: keys.publicKey,
        signingKey: rootKeys.privateKey,
        signingAlgorithm: EC,
        extensions: [
          new x509.BasicConstraintsExtension(false),
          // DER OCTET STRING: tag 0x04, length 16
          new x509.Extension(
            AAGUID_EXTENSION,
            false,
            Buffer.concat([Buffer.from([0x04, 0x10]), aaguidBytes(aaguid)])
          ),
        ],
        ...window,
      });
      return { der: new Uint8Array(leaf.rawData), key: KeyObject.from(keys.privateKey) };
    },
  };
}

function aaguidBytes(aaguid: string): Uint8Array {
  return Buffer.from(aaguid.replace(/-/g, ''), 'hex');
}

export class VirtualAuthenticator {
  readonly credentialId = Buffer.from('credential-0001');
  private readonly key: KeyObject;
  private readonly cose: Map<number | string, Cbor>;

  constructor(
    private readonly aaguid: string,
    private readonly alg: -7 | -37 = -7,
    private readonly rpId = 'internal.enterprise.eu',
    private readonly origin = 'https://internal.enterprise.eu'
  ) {
    const pair =
      alg === -7
        ? generateKeyPairSync('ec', { namedCurve: 'P-256' })
        : generateKeyPairSync('rsa', { modulusLength: 2048 });
    this.key = pair.privateKey;
    const jwk = pair.publicKey.export({ format: 'jwk' });
    const field = (name: 'x' | 'y' | 'n' | 'e') => Buffer.from(jwk[name] as string, 'base64url');
    this.cose = new Map<number | string, Cbor>(
      alg === -7
        ? [[1, 2], [3, alg], [-1, 1], [-2, field('x')], [-3, field('y')]]
        : [[1, 3], [3, alg], [-1, field('n')], [-2, field('e')]]
    );
  }

  register(
    challenge: string,
    attestation: 'none' | 'self' | { der: Uint8Array; key: KeyObject },
    options: { synced?: boolean } = {}
  ) {
    const clientDataJSON = this.clientData('webauthn.create', challenge);
    const length = Buffer.alloc(2);
    length.writeUInt16BE(this.credentialId.length);
    const authData = Buffer.concat([
      this.authData(0x45 | (options.synced ? 0x18 : 0), 0),
      aaguidBytes(this.aaguid),
      length,
      this.credentialId,
      cbor(this.cose),
    ]);
    const signed = Buffer.concat([authData, sha256(clientDataJSON)]);

    const attStmt = new Map<number | string, Cbor>();
    if (attestation === 'self') {
      attStmt.set('alg', this.alg).set('sig', this.sign(signed));
    } else if (attestation !== 'none') {
      attStmt
        .set('alg', -7)
        .set('sig', createSign('sha256').update(signed).sign(attestation.key))
        .set('x5c', [attestation.der]);
    }
    const attestationObject = cbor(
      new Map<number | string, Cbor>([
        ['fmt', attestation === 'none' ? 'none' : 'packed'],
        ['attStmt', attStmt],
        ['authData', authData],
      ])
    );
    return {
      ...this.envelope(),
      response: {
        clientDataJSON: b64url(clientDataJSON),
        attestationObject: b64url(attestationObject),
      },
    };
  }

  authenticate(challenge: string, counter: number) {
    const clientDataJSON = this.clientData('webauthn.get', challenge);
    const authenticatorData = this.authData(0x05, counter);
    return {
      ...this.envelope(),
      response: {
        clientDataJSON: b64url(clientDataJSON),
        authenticatorData: b64url(authenticatorData),
        signature: b64url(this.sign(Buffer.concat([authenticatorData, sha256(clientDataJSON)]))),
      },
    };
  }

  private envelope() {
    const id = b64url(this.credentialId);
    return { id, rawId: id, type: 'public-key' as const };
  }

  private clientData(type: string, challenge: string): string {
    return JSON.stringify({ type, challenge, origin: this.origin, crossOrigin: false });
  }

  private authData(flags: number, counter: number): Buffer {
    const tail = Buffer.alloc(5);
    tail.writeUInt8(flags, 0);
    tail.writeUInt32BE(counter, 1);
    return Buffer.concat([sha256(this.rpId), tail]);
  }

  private sign(data: Uint8Array): Buffer {
    const signer = createSign('sha256').update(data);
    // PS256 uses a salt as long as the digest.
    return this.alg === -37
      ? signer.sign({ key: this.key, padding: constants.RSA_PKCS1_PSS_PADDING, saltLength: 32 })
      : signer.sign(this.key);
  }
}
