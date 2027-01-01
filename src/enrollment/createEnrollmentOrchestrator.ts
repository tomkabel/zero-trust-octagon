import { MetadataService } from '@simplewebauthn/server';
import { configureAttestationTrust } from '../webauthn-server/attestationTrust';
import type { AttestationTrustOptions } from '../webauthn-server/attestationTrust';
import type { ZtaRedisPipelineManager } from '../zta-redis/ZtaRedisPipelineManager';
import { parseApprovedAaguids, ZtaEnrollmentOrchestrator } from './ZtaEnrollmentOrchestrator';

export interface EnrollmentConfig {
  redisManager: ZtaRedisPipelineManager;
  /** AAGUIDs of the authenticator models that the organization issues. */
  approvedAaguids: Iterable<string>;
  /** Default: trust the FIDO Metadata Service. */
  attestationTrust?: AttestationTrustOptions;
}

/**
 * Creates the enrollment service with its attestation trust in place. Await it once at start-up.
 * It throws if the MDS reports an approved model as compromised or, when no vendor roots are set,
 * does not list it. With vendor roots, an unlisted model passes this check even if no configured
 * root covers it; its registrations are then rejected.
 */
export async function createEnrollmentOrchestrator({
  redisManager,
  approvedAaguids,
  attestationTrust = {},
}: EnrollmentConfig): Promise<ZtaEnrollmentOrchestrator> {
  const aaguids = parseApprovedAaguids(approvedAaguids);
  await configureAttestationTrust(attestationTrust);

  if (attestationTrust.useMds !== false) {
    // Throws for a compromised model and, unless vendor roots are set, for an unlisted one.
    for (const aaguid of aaguids) {
      try {
        await MetadataService.getStatement(aaguid);
      } catch (cause) {
        throw new Error(`Infrastructure Fault: Approved model ${aaguid} cannot be trusted`, { cause });
      }
    }
  }

  return new ZtaEnrollmentOrchestrator(redisManager, aaguids);
}
