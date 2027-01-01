import { X509Certificate } from 'node:crypto';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { MetadataService, SettingsService } from '@simplewebauthn/server';
import { configureAttestationTrust } from '../attestationTrust';
import { EnterpriseWebAuthnServerValidator } from '../EnterpriseWebAuthnServerValidator';
import { createAttestationCa, VirtualAuthenticator } from './virtualAuthenticator';
import type { AttestationCa } from './virtualAuthenticator';

const AAGUID = 'adce0002-35bc-c60a-2b7b-40b2fed21711';
const CHALLENGE = Buffer.alloc(32, 7).toString('base64url');

let ca: AttestationCa;
beforeAll(async () => {
  ca = await createAttestationCa();
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.useRealTimers();
  for (const identifier of ['packed', 'tpm'] as const) {
    SettingsService.setRootCertificates({ identifier, certificates: [] });
  }
});

describe('configureAttestationTrust', () => {
  it('lets the validator accept a model that chains to a vendor root', async () => {
    await configureAttestationTrust({ useMds: false, vendorRoots: { packed: [ca.rootPem] } });

    const validator = new EnterpriseWebAuthnServerValidator({
      verifyChallenge: async () => true,
    } as any);
    const result = await validator.verifyRegistration(
      new VirtualAuthenticator(AAGUID).register(CHALLENGE, await ca.issue(AAGUID)),
      CHALLENGE,
      new Set([AAGUID])
    );
    expect(result.verified).toBe(true);
  });

  it('rejects a configuration without any trust source', async () => {
    await expect(configureAttestationTrust({ useMds: false })).rejects.toThrow(
      'No attestation trust source is configured'
    );
  });

  it('throws and trusts nothing when the MDS cannot be loaded', async () => {
    vi.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('offline'));
    await expect(
      configureAttestationTrust({ vendorRoots: { packed: [ca.rootPem] } })
    ).rejects.toThrow('FIDO MDS could not be loaded');
    expect(SettingsService.getRootCertificates({ identifier: 'packed' })).toEqual([]);
  });

  it.each([
    [undefined, 'strict'],
    [{ packed: ['root'] }, 'permissive'],
  ] as const)('with vendor roots %j uses %s MDS mode', async (roots, verificationMode) => {
    const initialize = vi.spyOn(MetadataService, 'initialize').mockResolvedValue();
    await configureAttestationTrust(roots && { vendorRoots: { packed: [ca.rootPem] } });
    expect(initialize).toHaveBeenCalledWith(expect.objectContaining({ verificationMode }));
  });

  it('downloads the MDS from a mirror and rejects an unsigned file', async () => {
    const fetch = vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response('not a signed file'));
    await expect(
      configureAttestationTrust({ mdsUrl: 'https://mds.internal.enterprise.eu/blob.jwt' })
    ).rejects.toThrow('FIDO MDS could not be loaded');
    expect(fetch.mock.calls.map(([url]) => String(url))).toEqual([
      'https://mds.internal.enterprise.eu/blob.jwt',
    ]);
  });

  it('rejects unusable roots', async () => {
    const configure = (pem: string) =>
      configureAttestationTrust({ useMds: false, vendorRoots: { packed: [pem] } });
    const leaf = new X509Certificate((await ca.issue(AAGUID)).der).toString();

    await expect(configure('not a certificate')).rejects.toThrow('not a valid certificate');
    await expect(configure(leaf)).rejects.toThrow('is not a CA');
    vi.useFakeTimers({ now: Date.now() + 86_400_000, toFake: ['Date'] });
    await expect(configure(ca.rootPem)).rejects.toThrow('has expired');
  });
});
