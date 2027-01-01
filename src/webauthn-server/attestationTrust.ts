import { X509Certificate } from 'node:crypto';
import { MetadataService, SettingsService } from '@simplewebauthn/server';

export interface AttestationTrustOptions {
  /** Load the FIDO Metadata Service. Default: true. */
  useMds?: boolean;
  /**
   * Where to download the MDS file. The public service limits request rates, so services that
   * restart often or run many replicas need an internal mirror. The file's signature is verified
   * either way.
   */
  mdsUrl?: string;
  /** PEM root certificates for authenticators that the MDS does not list. */
  vendorRoots?: { packed?: string[]; tpm?: string[] };
}

/**
 * Sets the roots that EnterpriseWebAuthnServerValidator trusts. Await it once at service start-up,
 * before accepting registrations. It throws rather than start with incomplete trust data.
 */
export async function configureAttestationTrust(
  { useMds = true, mdsUrl, vendorRoots = {} }: AttestationTrustOptions = {}
): Promise<void> {
  const packed = vendorRoots.packed ?? [];
  const tpm = vendorRoots.tpm ?? [];
  const hasVendorRoots = packed.length + tpm.length > 0;
  if (!useMds && !hasVendorRoots) {
    throw new Error('Infrastructure Fault: No attestation trust source is configured');
  }

  for (const pem of [...packed, ...tpm]) assertUsableRoot(pem);

  if (useMds) {
    // initialize() logs a failed download and carries on. The service would then run without
    // the compromised-model reports, so turn that failure into an error.
    const failures: unknown[] = [];
    await MetadataService.initialize({
      ...(mdsUrl && { mdsServers: [mdsUrl] }),
      // Strict mode rejects every model that the MDS does not list, which includes these.
      verificationMode: hasVendorRoots ? 'permissive' : 'strict',
      logger: { error: (...args) => failures.push(args.at(-1)) },
    });
    if (failures.length > 0) {
      throw new Error('Infrastructure Fault: FIDO MDS could not be loaded', { cause: failures[0] });
    }
  }

  SettingsService.setRootCertificates({ identifier: 'packed', certificates: packed });
  SettingsService.setRootCertificates({ identifier: 'tpm', certificates: tpm });
}

function assertUsableRoot(pem: string): void {
  let certificate: X509Certificate;
  try {
    certificate = new X509Certificate(pem);
  } catch (cause) {
    throw new Error('Infrastructure Fault: Attestation root is not a valid certificate', { cause });
  }
  if (!certificate.ca) {
    throw new Error(`Infrastructure Fault: Attestation root is not a CA (${certificate.subject})`);
  }
  if (new Date(certificate.validTo) < new Date()) {
    throw new Error(`Infrastructure Fault: Attestation root has expired (${certificate.subject})`);
  }
}
