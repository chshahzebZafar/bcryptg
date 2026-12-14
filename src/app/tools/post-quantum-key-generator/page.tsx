import type { Metadata } from 'next'
import Link from 'next/link'
import { ShieldCheck, ChevronRight } from 'lucide-react'
import { BreadcrumbSchema, ToolSchema } from '@/components/seo/JsonLd'
import { FaqList } from '@/components/ui/FaqList'
import { TipList } from '@/components/ui/TipList'
import { PQKeyTool } from './PQKeyTool'
import type { FAQ } from '@/types'

export const metadata: Metadata = {
  // Absolute title: with the site suffix this ran to ~90 characters and Google cut it off
  title: { absolute: 'Post-Quantum Key Generator: ML-KEM & ML-DSA (FIPS 203/204)' },
  description:
    'Generate ML-KEM (Kyber) and ML-DSA (Dilithium) keys in your browser, then encapsulate, sign and verify. With key sizes and Node.js, Python and OpenSSL code.',
  keywords: [
    'ml-kem generator', 'ml-dsa generator', 'post-quantum key generator', 'kyber key generator', 'dilithium online', 'pqc tool', 'fips 203',
    'ml-kem key sizes', 'ml-dsa signature size', 'ml-kem vs rsa', 'ml-kem vs ml-dsa', 'crystals kyber', 'quantum safe encryption',
  ],
  alternates: { canonical: 'https://bcryptgenerator.org/tools/post-quantum-key-generator' },
  openGraph: {
    siteName: 'BcryptGenerator.org',
    locale: 'en_US',
    title: 'Post-Quantum Key Generator: ML-KEM & ML-DSA (FIPS 203/204)',
    description: 'Generate ML-KEM and ML-DSA keys, encapsulate, sign and verify, entirely in your browser.',
    url: 'https://bcryptgenerator.org/tools/post-quantum-key-generator',
    images: [{ url: '/opengraph-image', width: 1200, height: 630, alt: 'Post-Quantum Key Generator' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Post-Quantum Key Generator: ML-KEM & ML-DSA',
    description: 'Generate ML-KEM and ML-DSA keys, encapsulate, sign and verify, entirely in your browser.',
    images: ['/opengraph-image'],
  },
}

const algorithms = [
  { name: 'ML-KEM', purpose: 'Key establishment: two parties agree on a shared secret', fips: 'FIPS 203', old: 'CRYSTALS-Kyber', replaces: 'RSA key transport, ECDH, X25519' },
  { name: 'ML-DSA', purpose: 'Digital signatures', fips: 'FIPS 204', old: 'CRYSTALS-Dilithium', replaces: 'RSA, ECDSA and EdDSA signatures' },
  { name: 'SLH-DSA', purpose: 'Digital signatures based only on hash functions; a conservative backup with larger signatures', fips: 'FIPS 205', old: 'SPHINCS+', replaces: 'RSA, ECDSA and EdDSA signatures' },
]

// PQC sizes from FIPS 203 Table 3 and FIPS 204 Table 2, checked against this tool's output.
// Classical sizes measured with Node.js crypto.
const sizes = [
  { name: 'RSA-2048', pub: '256 (294 as DER)', sec: '≈1,217 (PKCS#8 DER)', out: '256 signature' },
  { name: 'ECDSA P-256', pub: '65 (33 compressed)', sec: '32', out: '64 signature (69–72 as DER)' },
  { name: 'X25519', pub: '32', sec: '32', out: '32 (the other side’s public key)' },
  { name: 'ML-KEM-768', pub: '1,184', sec: '2,400', out: '1,088 ciphertext' },
  { name: 'ML-DSA-65', pub: '1,952', sec: '4,032', out: '3,309 signature' },
]

const parameterSets = [
  { name: 'ML-KEM-512', cat: '1', pub: '800', sec: '1,632', out: '768 ciphertext' },
  { name: 'ML-KEM-768', cat: '3', pub: '1,184', sec: '2,400', out: '1,088 ciphertext' },
  { name: 'ML-KEM-1024', cat: '5', pub: '1,568', sec: '3,168', out: '1,568 ciphertext' },
  { name: 'ML-DSA-44', cat: '2', pub: '1,312', sec: '2,560', out: '2,420 signature' },
  { name: 'ML-DSA-65', cat: '3', pub: '1,952', sec: '4,032', out: '3,309 signature' },
  { name: 'ML-DSA-87', cat: '5', pub: '2,592', sec: '4,896', out: '4,627 signature' },
]

const mistakes = [
  {
    title: 'Using ML-KEM keys to sign',
    body: <>ML-KEM can only establish a shared secret. It has no signing operation. For signatures, generate a separate ML-DSA (or SLH-DSA) key pair.</>,
  },
  {
    title: 'Expecting ML-KEM to encrypt a message directly',
    body: <>ML-KEM doesn&apos;t encrypt your data. It produces a random 32-byte shared secret. Use that secret as the key for a symmetric cipher such as AES-256-GCM, ideally after passing it through a KDF like HKDF, and encrypt the message with that.</>,
  },
  {
    title: 'Skipping hybrid mode in TLS',
    body: <>For TLS, use the hybrid key exchange <code>X25519MLKEM768</code>, which combines classical X25519 with ML-KEM-768. The connection stays secure as long as either one holds, which protects you if a flaw is found in the newer algorithm.</>,
  },
  {
    title: 'Storing secret keys from a web tool',
    body: <>Keys generated in any web page, this one included, are for learning and testing. Generate production keys on the system that will use them, with an audited library or OpenSSL, and keep them in a key store or HSM.</>,
  },
]

const faqs: FAQ[] = [
  {
    q: 'What is ML-KEM used for, and how is it different from RSA or ECDH?',
    a: 'ML-KEM is used to agree on a secret key over an untrusted network, the job RSA key transport and ECDH (including X25519) do today, for example in the TLS handshake. The difference is that ML-KEM is built on lattice problems that no known quantum algorithm solves efficiently, while RSA and ECDH fall to Shor\'s algorithm. ML-KEM keys and ciphertexts are larger (1,184 and 1,088 bytes for ML-KEM-768), but it is fast: in the generator above, each operation takes around a millisecond, even in JavaScript.',
  },
  {
    q: 'ML-KEM vs ML-DSA: which one do I need?',
    a: 'They do different jobs, so most systems need both. ML-KEM establishes shared secrets for encryption (replacing ECDH and RSA key exchange). ML-DSA creates digital signatures that prove who sent something and that it wasn\'t changed (replacing RSA, ECDSA and Ed25519 signatures). A key pair for one cannot be used for the other.',
  },
  {
    q: 'Is Kyber the same as ML-KEM?',
    a: 'Almost. ML-KEM is the standardized form of CRYSTALS-Kyber, published by NIST as FIPS 203 in August 2024. NIST made small changes during standardization, so ML-KEM keys and ciphertexts are not interchangeable with implementations of the earlier Kyber submission. In the same way, ML-DSA (FIPS 204) is the standardized form of CRYSTALS-Dilithium.',
  },
  {
    q: 'Is AES-256 quantum safe?',
    a: 'Yes, as far as anyone knows. The best known quantum attack on symmetric ciphers, Grover\'s algorithm, gives at most a square-root speedup on brute force, which leaves AES-256 with a very large security margin. That is why the post-quantum migration focuses on public-key algorithms like RSA and elliptic curves, not on AES.',
  },
  {
    q: 'Can quantum computers break bcrypt?',
    a: 'Not in any practical way. Bcrypt is a slow password hash, not public-key cryptography, so Shor\'s algorithm doesn\'t apply. Grover\'s algorithm could at best give a square-root speedup to guessing, and each guess still costs a full bcrypt computation. A long, random password matters far more. Try the bcrypt generator to hash one.',
  },
  {
    q: 'When do I have to migrate?',
    a: 'In the US, Executive Order 14412 (June 2026) requires federal agencies to move their high-value assets and high-impact systems to post-quantum key establishment by December 31, 2030, and to post-quantum digital signatures by December 31, 2031. On December 3, 2026, NIST said it will soon release a revised and more aggressive deprecation timeline for quantum-vulnerable algorithms. If you handle data that must stay confidential for years, start with key establishment now, because of "harvest now, decrypt later".',
  },
  {
    q: 'Are these keys generated on your server?',
    a: 'No. Everything runs in your browser using the open-source @noble/post-quantum library, which is loaded when you first click a button. Keys, messages and signatures are never sent to a server. Even so, use keys from this page for testing only.',
  },
  {
    q: 'Why are post-quantum keys so much bigger?',
    a: 'The math they rely on (structured lattices for ML-KEM and ML-DSA) needs larger keys than elliptic curves to reach the same security. An ML-KEM-768 public key is 1,184 bytes against 32 for X25519, and an ML-DSA-65 signature is 3,309 bytes against 64 for ECDSA P-256. They are still fast: generating keys and signing take only milliseconds.',
  },
]

export default function PostQuantumKeyGeneratorPage() {
  return (
    <>
      <ToolSchema
        name="Post-Quantum Key Generator (ML-KEM & ML-DSA)"
        path="/tools/post-quantum-key-generator"
        description="Generate ML-KEM (FIPS 203) and ML-DSA (FIPS 204) key pairs in the browser, encapsulate and decapsulate shared secrets, and sign and verify messages."
        featureList={[
          'ML-KEM-512, ML-KEM-768 and ML-KEM-1024 key generation, encapsulation and decapsulation',
          'ML-DSA-44, ML-DSA-65 and ML-DSA-87 key generation, signing and verification',
          'Hex or Base64 output with byte lengths',
          'Runs in the browser; nothing sent to a server',
        ]}
      />
      <BreadcrumbSchema
        items={[
          { name: 'Home', url: 'https://bcryptgenerator.org' },
          { name: 'Tools', url: 'https://bcryptgenerator.org/tools' },
          { name: 'Post-Quantum Key Generator', url: 'https://bcryptgenerator.org/tools/post-quantum-key-generator' },
        ]}
      />

      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-10 lg:py-14">
        <nav className="flex items-center gap-1.5 text-xs text-slate-500 mb-6" aria-label="Breadcrumb">
          <Link href="/" className="hover:text-slate-300 transition-colors">Home</Link>
          <ChevronRight size={12} />
          <Link href="/tools" className="hover:text-slate-300 transition-colors">Tools</Link>
          <ChevronRight size={12} />
          <span className="text-slate-400">Post-Quantum Key Generator</span>
        </nav>

        <div className="flex items-center gap-3 mb-3">
          <div className="w-9 h-9 bg-slate-800 border border-slate-700 rounded-lg flex items-center justify-center">
            <ShieldCheck size={17} className="text-blue-400" aria-hidden="true" />
          </div>
          <h1 className="text-3xl font-bold text-slate-50 tracking-tight">Post-Quantum Key Generator</h1>
        </div>
        <p className="text-slate-400 mb-8 leading-relaxed">
          Generate ML-KEM (FIPS 203) and ML-DSA (FIPS 204) key pairs, then encapsulate a shared secret or sign and verify a message. Everything runs in your browser; nothing is sent to our servers.
        </p>

        <PQKeyTool />

        <article className="prose max-w-none mt-4">
          <h2>What is post-quantum cryptography?</h2>
          <p>
            Almost all public-key cryptography in use today, RSA and elliptic-curve cryptography (ECDH, ECDSA, Ed25519, X25519), relies on problems that a large quantum computer could solve quickly with Shor&apos;s algorithm. No such computer exists yet, but data can be recorded now and decrypted later, once one does. This &quot;harvest now, decrypt later&quot; risk is why encrypted traffic that must stay secret for years needs protection today.
          </p>
          <p>
            Post-quantum cryptography (PQC) uses different math that no known quantum algorithm breaks efficiently. It runs on ordinary computers. In August 2024 NIST published the first three standards: FIPS 203, 204 and 205.
          </p>
          <p>
            For a plain-English overview of what is and isn&apos;t at risk (RSA, AES, SHA-256 and bcrypt), read{' '}
            <Link href="/blog/can-quantum-computers-break-encryption">can quantum computers break encryption?</Link>
          </p>

          <h2>ML-KEM vs ML-DSA vs SLH-DSA</h2>
          <div className="overflow-x-auto">
            <table>
              <thead>
                <tr><th>Algorithm</th><th>Purpose</th><th>Standard</th><th>Former name</th><th>Replaces</th></tr>
              </thead>
              <tbody>
                {algorithms.map(a => (
                  <tr key={a.name}><td>{a.name}</td><td>{a.purpose}</td><td>{a.fips}</td><td>{a.old}</td><td>{a.replaces}</td></tr>
                ))}
              </tbody>
            </table>
          </div>
          <p>
            ML-KEM and ML-DSA are what most systems will use. SLH-DSA is a fallback whose security rests only on hash functions, at the cost of much larger signatures.
          </p>

          <h2>Key and signature sizes compared</h2>
          <p>Sizes in bytes. Post-quantum keys and signatures are much larger than classical ones:</p>
          <div className="overflow-x-auto">
            <table>
              <thead>
                <tr><th>Algorithm</th><th>Public key</th><th>Secret key</th><th>Ciphertext / signature</th></tr>
              </thead>
              <tbody>
                {sizes.map(s => (
                  <tr key={s.name}><td>{s.name}</td><td>{s.pub}</td><td>{s.sec}</td><td>{s.out}</td></tr>
                ))}
              </tbody>
            </table>
          </div>
          <p>
            The ML-KEM and ML-DSA figures come from FIPS 203 and FIPS 204 and match what the generator above produces. Every ML-KEM parameter set yields a 32-byte shared secret.
          </p>

          <h2>Which parameter set should I use?</h2>
          <p>
            Use <strong>ML-KEM-768</strong> and <strong>ML-DSA-65</strong> as the general default: they target NIST security category 3, roughly comparable to AES-192. For secrets that must last for decades, or where policy requires the highest level, use <strong>ML-KEM-1024</strong> and <strong>ML-DSA-87</strong> (category 5, roughly comparable to AES-256). The smaller sets save bandwidth on constrained devices.
          </p>
          <div className="overflow-x-auto">
            <table>
              <thead>
                <tr><th>Parameter set</th><th>Security category</th><th>Public key</th><th>Secret key</th><th>Ciphertext / signature</th></tr>
              </thead>
              <tbody>
                {parameterSets.map(p => (
                  <tr key={p.name}><td>{p.name}</td><td>{p.cat}</td><td>{p.pub}</td><td>{p.sec}</td><td>{p.out}</td></tr>
                ))}
              </tbody>
            </table>
          </div>

          <h2>Generate ML-KEM and ML-DSA keys in code</h2>
          <p><strong>Node.js</strong> with <code>@noble/post-quantum</code> (the library this page uses)</p>
          <pre><code>{`import { ml_kem768 } from '@noble/post-quantum/ml-kem.js'
import { ml_dsa65 } from '@noble/post-quantum/ml-dsa.js'
import { equalBytes } from '@noble/post-quantum/utils.js'

// ML-KEM-768: agree on a 32-byte shared secret
const { publicKey, secretKey } = ml_kem768.keygen()
const { cipherText, sharedSecret } = ml_kem768.encapsulate(publicKey)
const recovered = ml_kem768.decapsulate(cipherText, secretKey)
console.log(equalBytes(sharedSecret, recovered)) // true

// ML-DSA-65: sign and verify
const keys = ml_dsa65.keygen()
const msg = new TextEncoder().encode('hello')
const sig = ml_dsa65.sign(msg, keys.secretKey)
console.log(ml_dsa65.verify(sig, msg, keys.publicKey)) // true`}</code></pre>
          <p><strong>Python</strong> with <code>pqcrypto</code> (<code>pip install pqcrypto</code>)</p>
          <pre><code>{`from pqcrypto import InvalidSignatureError
from pqcrypto.kem import ml_kem_768
from pqcrypto.sign import ml_dsa_65

# ML-KEM-768: agree on a shared secret
public_key, secret_key = ml_kem_768.keygen()
ciphertext, shared_secret = ml_kem_768.encaps(public_key)
assert ml_kem_768.decaps(secret_key, ciphertext) == shared_secret

# ML-DSA-65: sign, then verify (raises if the signature is invalid)
pk, sk = ml_dsa_65.keygen()
signature = ml_dsa_65.sign(sk, b"hello")
try:
    ml_dsa_65.verify(pk, b"hello", signature)
    print("valid")
except InvalidSignatureError:
    print("invalid")`}</code></pre>
          <p><strong>OpenSSL 3.5 or later</strong></p>
          <pre><code>{`# ML-KEM-768: key pair, then encapsulate and decapsulate
openssl genpkey -algorithm ML-KEM-768 -out kem.pem
openssl pkey -in kem.pem -pubout -out kem.pub.pem
openssl pkeyutl -encap -inkey kem.pub.pem -pubin -out ct.bin -secret ss1.bin
openssl pkeyutl -decap -inkey kem.pem -in ct.bin -secret ss2.bin

# ML-DSA-65: key pair, sign and verify
openssl genpkey -algorithm ML-DSA-65 -out dsa.pem
openssl pkey -in dsa.pem -pubout -out dsa.pub.pem
openssl pkeyutl -sign -inkey dsa.pem -in msg.txt -out sig.bin
openssl pkeyutl -verify -pubin -inkey dsa.pub.pem -in msg.txt -sigfile sig.bin`}</code></pre>
          <p>Check your version with <code>openssl version</code>. Earlier releases don&apos;t include these algorithms.</p>

          <h2>Common mistakes</h2>
        </article>

        <TipList items={mistakes} />

        <article className="prose max-w-none">
          <h2>Post-quantum keys vs password hashing</h2>
          <p>
            Post-quantum algorithms replace public-key cryptography. They don&apos;t change how passwords should be stored: a slow, salted hash like bcrypt or Argon2id is still the right tool, and quantum computers don&apos;t change that. Hash a password with the <Link href="/">bcrypt generator</Link>, compare the two algorithms in <Link href="/blog/bcrypt-vs-argon2">bcrypt vs Argon2</Link>, or fingerprint files and text with the <Link href="/tools/hash-generator">hash generator</Link>.
          </p>
        </article>

        <div className="mt-12">
          <FaqList faqs={faqs} heading="Post-Quantum Key Generator FAQ" />
        </div>
      </div>
    </>
  )
}
