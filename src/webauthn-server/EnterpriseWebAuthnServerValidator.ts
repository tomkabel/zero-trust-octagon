import {
  MetadataService,
  SettingsService,
  verifyRegistrationResponse,
  verifyAuthenticationResponse,
} from '@simplewebauthn/server';
import type {
  AuthenticationResponseJSON,
  AuthenticatorTransport,
  RegistrationResponseJSON,
  VerifiedRegistrationResponse,
  VerifiedAuthenticationResponse,
} from '@simplewebauthn/server';
import { decodeAttestationObject } from '@simplewebauthn/server/helpers';
import { ZtaRedisPipelineManager } from '../zta-redis/ZtaRedisPipelineManager';

export interface EnterpriseValidationResult {
  verified: boolean;
  aaguid: string;
  credentialId: string;
  publicKey: string;
  counter: number;
  deviceType: 'single_device' | 'multi_device';
}

export interface AuthenticationResult {
  verified: boolean;
  credentialId: string;
  counter: number;
}

export interface StoredCredential {
  publicKey: string;
  counter: number;
  transports?: AuthenticatorTransport[];
}

export interface RegistrationPayload {
  id: string;
  rawId: string;
  type: 'public-key';
  response: {
    clientDataJSON: string;
    attestationObject: string;
    transports?: AuthenticatorTransport[];
  };
  clientExtensionResults?: RegistrationResponseJSON['clientExtensionResults'];
}

export interface AuthenticationPayload {
  id: string;
  rawId: string;
  type: 'public-key';
  response: {
    clientDataJSON: string;
    authenticatorData: string;
    signature: string;
    userHandle?: string;
  };
  clientExtensionResults?: AuthenticationResponseJSON['clientExtensionResults'];
}

export class EnterpriseWebAuthnServerValidator {
  private static EXPECTED_RP_ID = 'internal.enterprise.eu';
  // The RP ID must equal the origin's host or be a parent domain of it.
  private static EXPECTED_ORIGIN = 'https://internal.enterprise.eu';
  // ES256 and PS256, as offered by ZtaEnrollmentOrchestrator. The library default omits PS256.
  private static SUPPORTED_ALGORITHMS = [-7, -37];
  // Formats whose verifier compares the AAGUID with the one in the attestation certificate.
  private static AAGUID_BOUND_FORMATS = new Set(['packed', 'tpm']);

  constructor(private redisPipeline: ZtaRedisPipelineManager) {}

  async verifyRegistration(
    payload: RegistrationPayload,
    expectedChallenge: string,
    whitelist: Set<string>
  ): Promise<EnterpriseValidationResult> {
    const isValid = await this.redisPipeline.verifyChallenge(expectedChallenge);
    if (!isValid) {
      throw new Error('Security Violation: Challenge invalid or replayed.');
    }

    let verification: VerifiedRegistrationResponse;
    try {
      verification = await verifyRegistrationResponse({
        response: { ...payload, clientExtensionResults: payload.clientExtensionResults ?? {} },
        expectedChallenge,
        expectedOrigin: EnterpriseWebAuthnServerValidator.EXPECTED_ORIGIN,
        expectedRPID: EnterpriseWebAuthnServerValidator.EXPECTED_RP_ID,
        requireUserVerification: true,
        supportedAlgorithmIDs: EnterpriseWebAuthnServerValidator.SUPPORTED_ALGORITHMS,
      });
    } catch (err: unknown) {
      throw new Error(
        `Security Violation: Cryptographic validation failed — ${(err as Error).message}`
      );
    }

    const { verified, registrationInfo } = verification;
    if (!verified || !registrationInfo) {
      throw new Error('Security Violation: Registration verification returned unsafe state.');
    }

    const { aaguid, credential, credentialDeviceType } = registrationInfo;

    if (aaguid === '00000000-0000-0000-0000-000000000000') {
      throw new Error(
        'Security Violation: Attestation metadata is anonymized. Enterprise Attestation required.'
      );
    }

    if (!whitelist.has(aaguid)) {
      throw new Error(
        `Security Violation: Hardware authenticator not in enterprise whitelist (AAGUID: ${aaguid}).`
      );
    }

    await EnterpriseWebAuthnServerValidator.requireTrustedAttestation(registrationInfo);

    return {
      verified: true,
      aaguid,
      credentialId: credential.id,
      publicKey: Buffer.from(credential.publicKey).toString('base64url'),
      counter: credential.counter,
      deviceType: credentialDeviceType === 'singleDevice' ? 'single_device' : 'multi_device',
    };
  }

  async verifyAuthentication(
    payload: AuthenticationPayload,
    expectedChallenge: string,
    storedCredential: StoredCredential
  ): Promise<AuthenticationResult> {
    const isValid = await this.redisPipeline.verifyChallenge(expectedChallenge);
    if (!isValid) {
      throw new Error('Security Violation: Challenge invalid or replayed.');
    }

    let verification: VerifiedAuthenticationResponse;
    try {
      verification = await verifyAuthenticationResponse({
        response: { ...payload, clientExtensionResults: payload.clientExtensionResults ?? {} },
        expectedChallenge,
        expectedOrigin: EnterpriseWebAuthnServerValidator.EXPECTED_ORIGIN,
        expectedRPID: EnterpriseWebAuthnServerValidator.EXPECTED_RP_ID,
        credential: {
          id: payload.id,
          publicKey: Buffer.from(storedCredential.publicKey, 'base64url'),
          counter: storedCredential.counter,
          transports: storedCredential.transports || [],
        },
        requireUserVerification: true,
      });
    } catch (err: unknown) {
      throw new Error(
        `Security Violation: Authentication verification failed — ${(err as Error).message}`
      );
    }

    const { verified, authenticationInfo } = verification;
    if (!verified || !authenticationInfo) {
      throw new Error('Security Violation: Authentication verification returned unsafe state.');
    }

    return {
      verified: true,
      credentialId: authenticationInfo.credentialID,
      counter: authenticationInfo.newCounter,
    };
  }

  /**
   * The AAGUID is only a claim until an attestation certificate that chains to a trusted root
   * vouches for it. The library accepts `none` and self attestation, and skips the chain check
   * when no root is configured, so an attacker could claim any whitelisted AAGUID. Fail closed.
   *
   * Trust comes from `MetadataService.initialize()` (FIDO MDS) or, per format, from
   * `SettingsService.setRootCertificates()`. Call one of them at service start-up.
   */
  private static async requireTrustedAttestation(
    info: NonNullable<VerifiedRegistrationResponse['registrationInfo']>
  ): Promise<void> {
    const { fmt, aaguid, attestationObject } = info;
    const x5c = decodeAttestationObject(attestationObject).get('attStmt').get('x5c');

    if (!EnterpriseWebAuthnServerValidator.AAGUID_BOUND_FORMATS.has(fmt) || !x5c?.length) {
      throw new Error(
        `Security Violation: Attestation does not prove the hardware model (format: ${fmt}).`
      );
    }

    const hasTrustAnchor =
      SettingsService.getRootCertificates({ identifier: fmt }).length > 0 ||
      (await MetadataService.getStatement(aaguid)) !== undefined;
    if (!hasTrustAnchor) {
      throw new Error(
        `Security Violation: No trusted attestation root is configured for AAGUID ${aaguid}.`
      );
    }
  }
}
