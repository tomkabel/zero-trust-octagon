import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { MetadataService, SettingsService } from '@simplewebauthn/server';
import { createEnrollmentOrchestrator } from '../createEnrollmentOrchestrator';
import { createAttestationCa, VirtualAuthenticator } from '../../webauthn-server/__tests__/virtualAuthenticator';
import type { AttestationCa } from '../../webauthn-server/__tests__/virtualAuthenticator';

const AAGUID = 'adce0002-35bc-c60a-2b7b-40b2fed21711';
const CHALLENGE = Buffer.alloc(32, 7).toString('base64url');
const redisManager = {
  connect: async () => {},
  disconnect: async () => {},
  verifyChallenge: async () => true,
} as any;

let ca: AttestationCa;
beforeAll(async () => {
  ca = await createAttestationCa();
});

afterEach(() => {
  vi.restoreAllMocks();
  SettingsService.setRootCertificates({ identifier: 'packed', certificates: [] });
});

describe('createEnrollmentOrchestrator', () => {
  const vendorOnly = () => ({ useMds: false, vendorRoots: { packed: [ca.rootPem] } });

  it('enrolls an approved model through the real validator', async () => {
    const enrollment = await createEnrollmentOrchestrator({
      redisManager,
      approvedAaguids: [AAGUID.toUpperCase()],
      attestationTrust: vendorOnly(),
    });
    const device = new VirtualAuthenticator(AAGUID);
    const result = await enrollment.finalizeEnrollment({
      clientPayload: device.register(CHALLENGE, await ca.issue(AAGUID)),
      challenge: CHALLENGE,
    });
    expect(result).toEqual({
      success: true,
      credentialId: device.credentialId.toString('base64url'),
    });
  });

  it('rejects a genuine device of a model that is not approved', async () => {
    const other = '11111111-2222-3333-4444-555555555555';
    const enrollment = await createEnrollmentOrchestrator({
      redisManager,
      approvedAaguids: [AAGUID],
      attestationTrust: vendorOnly(),
    });
    await expect(
      enrollment.finalizeEnrollment({
        clientPayload: new VirtualAuthenticator(other).register(CHALLENGE, await ca.issue(other)),
        challenge: CHALLENGE,
      })
    ).rejects.toThrow('not in enterprise whitelist');
  });

  it('refuses to start when the MDS rejects an approved model', async () => {
    vi.spyOn(MetadataService, 'initialize').mockResolvedValue();
    vi.spyOn(MetadataService, 'getStatement').mockRejectedValue(new Error('unlisted'));
    await expect(
      createEnrollmentOrchestrator({ redisManager, approvedAaguids: [AAGUID] })
    ).rejects.toThrow(`Approved model ${AAGUID} cannot be trusted`);
  });
});
