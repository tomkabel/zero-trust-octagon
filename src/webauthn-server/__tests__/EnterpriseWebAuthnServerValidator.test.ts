import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { SettingsService } from '@simplewebauthn/server';
import { EnterpriseWebAuthnServerValidator } from '../EnterpriseWebAuthnServerValidator';
import { createAttestationCa, VirtualAuthenticator } from './virtualAuthenticator';
import type { AttestationCa } from './virtualAuthenticator';

const AAGUID = 'adce0002-35bc-c60a-2b7b-40b2fed21711';
const OTHER_AAGUID = 'ffffffff-ffff-ffff-ffff-ffffffffffff';
const WHITELIST = new Set([AAGUID]);
const CHALLENGE = Buffer.alloc(32, 7).toString('base64url');

const verifyChallenge = vi.fn();
const validator = new EnterpriseWebAuthnServerValidator({ verifyChallenge } as any);

let ca: AttestationCa;
let untrustedCa: AttestationCa;

function trust(...certificates: string[]) {
  SettingsService.setRootCertificates({ identifier: 'packed', certificates });
}

beforeAll(async () => {
  [ca, untrustedCa] = await Promise.all([createAttestationCa(), createAttestationCa()]);
});

beforeEach(() => {
  verifyChallenge.mockReset().mockResolvedValue(true);
  trust(ca.rootPem);
});

afterEach(() => trust());

describe('verifyRegistration', () => {
  const register = (payload: any) => validator.verifyRegistration(payload, CHALLENGE, WHITELIST);

  it('rejects a replayed challenge', async () => {
    verifyChallenge.mockResolvedValue(false);
    const payload = new VirtualAuthenticator(AAGUID).register(CHALLENGE, await ca.issue(AAGUID));
    await expect(register(payload)).rejects.toThrow('Challenge invalid or replayed');
  });

  it('accepts an approved model with a trusted attestation chain', async () => {
    const authenticator = new VirtualAuthenticator(AAGUID);
    const result = await register(authenticator.register(CHALLENGE, await ca.issue(AAGUID)));

    expect(result).toMatchObject({
      verified: true,
      aaguid: AAGUID,
      credentialId: authenticator.credentialId.toString('base64url'),
      counter: 0,
      deviceType: 'single_device',
    });
  });

  it('reports a synced credential as multi_device', async () => {
    const payload = new VirtualAuthenticator(AAGUID).register(CHALLENGE, await ca.issue(AAGUID), {
      synced: true,
    });
    expect((await register(payload)).deviceType).toBe('multi_device');
  });

  it('rejects an anonymized AAGUID', async () => {
    const zero = '00000000-0000-0000-0000-000000000000';
    const payload = new VirtualAuthenticator(zero).register(CHALLENGE, 'none');
    await expect(register(payload)).rejects.toThrow('Attestation metadata is anonymized');
  });

  it('rejects a model outside the whitelist', async () => {
    const payload = new VirtualAuthenticator(OTHER_AAGUID).register(
      CHALLENGE,
      await ca.issue(OTHER_AAGUID)
    );
    await expect(register(payload)).rejects.toThrow('not in enterprise whitelist');
  });

  it.each(['none', 'self'] as const)(
    'rejects %s attestation that claims an approved AAGUID',
    async (attestation) => {
      const payload = new VirtualAuthenticator(AAGUID).register(CHALLENGE, attestation);
      await expect(register(payload)).rejects.toThrow('does not prove the hardware model');
    }
  );

  it('rejects an attestation certificate from an unknown root', async () => {
    const payload = new VirtualAuthenticator(AAGUID).register(
      CHALLENGE,
      await untrustedCa.issue(AAGUID)
    );
    await expect(register(payload)).rejects.toThrow('Cryptographic validation failed');
  });

  it('rejects an attestation certificate issued for another model', async () => {
    const payload = new VirtualAuthenticator(AAGUID).register(
      CHALLENGE,
      await ca.issue(OTHER_AAGUID)
    );
    await expect(register(payload)).rejects.toThrow('Cryptographic validation failed');
  });

  it('fails closed when no attestation root is configured', async () => {
    trust();
    const payload = new VirtualAuthenticator(AAGUID).register(CHALLENGE, await ca.issue(AAGUID));
    await expect(register(payload)).rejects.toThrow('No trusted attestation root is configured');
  });

  it('rejects another origin', async () => {
    const payload = new VirtualAuthenticator(
      AAGUID,
      -7,
      'internal.enterprise.eu',
      'https://evil.example'
    ).register(CHALLENGE, await ca.issue(AAGUID));
    await expect(register(payload)).rejects.toThrow('Cryptographic validation failed');
  });
});

describe('verifyAuthentication', () => {
  async function enroll(alg: -7 | -37 = -7) {
    const authenticator = new VirtualAuthenticator(AAGUID, alg);
    const { publicKey } = await validator.verifyRegistration(
      authenticator.register(CHALLENGE, await ca.issue(AAGUID)),
      CHALLENGE,
      WHITELIST
    );
    return { authenticator, publicKey };
  }

  it.each([
    ['ES256', -7],
    ['PS256', -37],
  ] as const)('verifies an assertion from an enrolled %s credential', async (_name, alg) => {
    const { authenticator, publicKey } = await enroll(alg);
    const result = await validator.verifyAuthentication(
      authenticator.authenticate(CHALLENGE, 5),
      CHALLENGE,
      { publicKey, counter: 4, transports: ['usb'] }
    );
    expect(result).toEqual({
      verified: true,
      credentialId: authenticator.credentialId.toString('base64url'),
      counter: 5,
    });
  });

  it('rejects a replayed challenge', async () => {
    const { authenticator, publicKey } = await enroll();
    verifyChallenge.mockResolvedValue(false);
    await expect(
      validator.verifyAuthentication(authenticator.authenticate(CHALLENGE, 5), CHALLENGE, {
        publicKey,
        counter: 4,
      })
    ).rejects.toThrow('Challenge invalid or replayed');
  });

  it('rejects a signature from another key', async () => {
    const { publicKey } = await enroll();
    const impostor = new VirtualAuthenticator(AAGUID);
    await expect(
      validator.verifyAuthentication(impostor.authenticate(CHALLENGE, 5), CHALLENGE, {
        publicKey,
        counter: 4,
      })
    ).rejects.toThrow('Security Violation');
  });

  it('rejects a counter that did not advance', async () => {
    const { authenticator, publicKey } = await enroll();
    await expect(
      validator.verifyAuthentication(authenticator.authenticate(CHALLENGE, 4), CHALLENGE, {
        publicKey,
        counter: 4,
      })
    ).rejects.toThrow('Authentication verification failed');
  });
});
