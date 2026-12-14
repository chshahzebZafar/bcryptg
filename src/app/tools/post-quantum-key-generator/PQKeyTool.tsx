'use client'
import { useState } from 'react'
import { CheckCircle2, XCircle, Eye, EyeOff, AlertTriangle } from 'lucide-react'
import { CopyButton } from '@/components/ui/CopyButton'

type Tab = 'kem' | 'dsa'
type Format = 'hex' | 'base64'
type KemSet = '512' | '768' | '1024'
type DsaSet = '44' | '65' | '87'

interface KeyPair { publicKey: Uint8Array; secretKey: Uint8Array }

// The library is loaded on first use, so it isn't part of the page's initial JavaScript
async function loadKem(set: KemSet) {
  const m = await import('@noble/post-quantum/ml-kem.js')
  return set === '512' ? m.ml_kem512 : set === '1024' ? m.ml_kem1024 : m.ml_kem768
}
async function loadDsa(set: DsaSet) {
  const m = await import('@noble/post-quantum/ml-dsa.js')
  return set === '44' ? m.ml_dsa44 : set === '87' ? m.ml_dsa87 : m.ml_dsa65
}

function encode(bytes: Uint8Array, format: Format): string {
  if (format === 'hex') return Array.from(bytes, b => b.toString(16).padStart(2, '0')).join('')
  let bin = ''
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000))
  return btoa(bin)
}

function decode(text: string, format: Format): Uint8Array {
  const s = text.replace(/\s+/g, '')
  if (format === 'hex') {
    if (s.length % 2 !== 0 || !/^[0-9a-fA-F]*$/.test(s)) throw new Error('Signature is not valid hex.')
    const out = new Uint8Array(s.length / 2)
    for (let i = 0; i < out.length; i++) out[i] = parseInt(s.slice(i * 2, i * 2 + 2), 16)
    return out
  }
  let bin: string
  try { bin = atob(s) } catch { throw new Error('Signature is not valid Base64.') }
  return Uint8Array.from(bin, c => c.charCodeAt(0))
}

const errorText = (e: unknown) => (e instanceof Error ? e.message : 'Something went wrong.')
const ms = (t: number) => `${t < 10 ? t.toFixed(1) : Math.round(t)} ms`

function Segmented<T extends string>({ label, value, options, onChange }: {
  label: string
  value: T
  options: { value: T; label: string }[]
  onChange: (v: T) => void
}) {
  return (
    <div>
      <span className="block text-sm font-medium text-slate-300 mb-1.5">{label}</span>
      <div className="flex flex-wrap gap-2" role="group" aria-label={label}>
        {options.map(o => (
          <button
            key={o.value}
            type="button"
            onClick={() => onChange(o.value)}
            aria-pressed={value === o.value}
            className={`px-3.5 py-1.5 rounded-md text-sm font-medium border transition-colors cursor-pointer ${
              value === o.value ? 'bg-blue-600 border-blue-500 text-white' : 'bg-slate-800 border-slate-700 text-slate-300 hover:bg-slate-700'
            }`}
          >
            {o.label}
          </button>
        ))}
      </div>
    </div>
  )
}

function Output({ label, bytes, format, secret = false }: { label: string; bytes: Uint8Array; format: Format; secret?: boolean }) {
  const [shown, setShown] = useState(false)
  const hidden = secret && !shown
  const text = encode(bytes, format)
  return (
    <div className="bg-slate-950 border border-slate-800 rounded-lg p-4">
      <div className="flex items-center justify-between gap-3 mb-2">
        <span className="text-xs text-slate-400 uppercase tracking-wide">
          {label} <span className="normal-case tracking-normal text-slate-500">· {bytes.length.toLocaleString('en-US')} bytes</span>
        </span>
        <div className="flex items-center gap-2">
          {secret && (
            <button
              type="button"
              onClick={() => setShown(s => !s)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-sm font-medium bg-slate-700 text-slate-300 border border-slate-600 hover:bg-slate-600 hover:text-slate-100 transition-colors cursor-pointer"
            >
              {shown ? <EyeOff size={14} aria-hidden="true" /> : <Eye size={14} aria-hidden="true" />}
              {shown ? 'Hide' : 'Show secret key'}
            </button>
          )}
          {!hidden && <CopyButton text={text} />}
        </div>
      </div>
      {hidden ? (
        <p className="text-sm text-slate-500">Hidden. Demo/testing only. Never use keys generated in a web page for production.</p>
      ) : (
        <p className="hash-output text-emerald-400 text-sm select-all max-h-40 overflow-y-auto">{text}</p>
      )}
    </div>
  )
}

function Badge({ ok, yes, no }: { ok: boolean; yes: string; no: string }) {
  return ok ? (
    <span className="inline-flex items-center gap-1.5 text-sm px-3 py-1 rounded-full font-medium bg-emerald-900 text-emerald-300 border border-emerald-700">
      <CheckCircle2 size={15} aria-hidden="true" /> {yes}
    </span>
  ) : (
    <span className="inline-flex items-center gap-1.5 text-sm px-3 py-1 rounded-full font-medium bg-red-950 text-red-300 border border-red-800">
      <XCircle size={15} aria-hidden="true" /> {no}
    </span>
  )
}

const primary = 'w-full bg-blue-600 hover:bg-blue-700 disabled:bg-slate-700 disabled:text-slate-500 disabled:cursor-not-allowed text-white font-semibold px-6 py-3 rounded-lg transition-colors cursor-pointer'
const secondary = 'w-full bg-slate-700 hover:bg-slate-600 disabled:bg-slate-800 disabled:text-slate-600 disabled:cursor-not-allowed text-slate-100 font-semibold px-6 py-3 rounded-lg transition-colors cursor-pointer'

function KemPanel({ format }: { format: Format }) {
  const [set, setSet] = useState<KemSet>('768')
  const [keys, setKeys] = useState<KeyPair | null>(null)
  const [enc, setEnc] = useState<{ cipherText: Uint8Array; sharedSecret: Uint8Array } | null>(null)
  const [recovered, setRecovered] = useState<Uint8Array | null>(null)
  const [times, setTimes] = useState<{ keygen?: number; encap?: number; decap?: number }>({})
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  function reset(s: KemSet) { setSet(s); setKeys(null); setEnc(null); setRecovered(null); setTimes({}); setError('') }

  async function run(step: 'keygen' | 'encap' | 'decap') {
    setBusy(true); setError('')
    try {
      const kem = await loadKem(set)
      const t = performance.now()
      if (step === 'keygen') {
        const k = kem.keygen()
        setTimes({ keygen: performance.now() - t }); setKeys(k); setEnc(null); setRecovered(null)
      } else if (step === 'encap' && keys) {
        const e = kem.encapsulate(keys.publicKey)
        setTimes(p => ({ keygen: p.keygen, encap: performance.now() - t })); setEnc(e); setRecovered(null)
      } else if (step === 'decap' && keys && enc) {
        const r = kem.decapsulate(enc.cipherText, keys.secretKey)
        setTimes(p => ({ ...p, decap: performance.now() - t })); setRecovered(r)
      }
    } catch (e) {
      setError(errorText(e))
    } finally {
      setBusy(false)
    }
  }

  const match = recovered && enc ? recovered.length === enc.sharedSecret.length && recovered.every((b, i) => b === enc.sharedSecret[i]) : null

  return (
    <div className="space-y-4">
      <Segmented<KemSet>
        label="Parameter set"
        value={set}
        onChange={reset}
        options={[{ value: '512', label: 'ML-KEM-512' }, { value: '768', label: 'ML-KEM-768' }, { value: '1024', label: 'ML-KEM-1024' }]}
      />
      <button type="button" onClick={() => run('keygen')} disabled={busy} className={primary}>
        Generate key pair
      </button>
      {keys && (
        <>
          {times.keygen !== undefined && <p className="text-xs text-slate-500">Key pair generated in {ms(times.keygen)}</p>}
          <Output label="Public (encapsulation) key" bytes={keys.publicKey} format={format} />
          <Output label="Secret (decapsulation) key" bytes={keys.secretKey} format={format} secret />
          <button type="button" onClick={() => run('encap')} disabled={busy} className={secondary}>
            Encapsulate with the public key
          </button>
        </>
      )}
      {enc && (
        <>
          {times.encap !== undefined && <p className="text-xs text-slate-500">Encapsulated in {ms(times.encap)}</p>}
          <Output label="Ciphertext" bytes={enc.cipherText} format={format} />
          <Output label="Shared secret (sender)" bytes={enc.sharedSecret} format={format} />
          <button type="button" onClick={() => run('decap')} disabled={busy} className={secondary}>
            Decapsulate with the secret key
          </button>
        </>
      )}
      {recovered && (
        <>
          {times.decap !== undefined && <p className="text-xs text-slate-500">Decapsulated in {ms(times.decap)}</p>}
          <Output label="Shared secret (recovered)" bytes={recovered} format={format} />
          <div aria-live="polite">
            <Badge ok={match === true} yes="Shared secrets match" no="Mismatch" />
          </div>
        </>
      )}
      {error && <p role="alert" className="text-sm text-red-400">{error}</p>}
    </div>
  )
}

function DsaPanel({ format }: { format: Format }) {
  const [set, setSet] = useState<DsaSet>('65')
  const [keys, setKeys] = useState<KeyPair | null>(null)
  const [message, setMessage] = useState('Hello, post-quantum world!')
  const [sigText, setSigText] = useState('')
  const [sigFormat, setSigFormat] = useState<Format>(format)
  const [sigLength, setSigLength] = useState(0)
  const [valid, setValid] = useState<boolean | null>(null)
  const [times, setTimes] = useState<{ keygen?: number; sign?: number; verify?: number }>({})
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  // Keep the editable signature in the selected output format. If the user has edited it
  // into text that no longer decodes, leave it as typed in its original format.
  if (sigText && sigFormat !== format) {
    let converted: string | null = null
    try { converted = encode(decode(sigText, sigFormat), format) } catch { converted = null }
    if (converted !== null) { setSigText(converted); setSigFormat(format) }
  }

  function reset(s: DsaSet) { setSet(s); setKeys(null); setSigText(''); setSigLength(0); setValid(null); setTimes({}); setError('') }

  async function run(step: 'keygen' | 'sign' | 'verify') {
    setBusy(true); setError('')
    try {
      const dsa = await loadDsa(set)
      const msg = new TextEncoder().encode(message)
      const t = performance.now()
      if (step === 'keygen') {
        const k = dsa.keygen()
        setTimes({ keygen: performance.now() - t }); setKeys(k); setSigText(''); setSigLength(0); setValid(null)
      } else if (step === 'sign' && keys) {
        const sig = dsa.sign(msg, keys.secretKey)
        setTimes(p => ({ keygen: p.keygen, sign: performance.now() - t }))
        setSigText(encode(sig, format)); setSigFormat(format); setSigLength(sig.length); setValid(null)
      } else if (step === 'verify' && keys) {
        const sig = decode(sigText, sigFormat)
        const v0 = performance.now()
        const ok = dsa.verify(sig, msg, keys.publicKey)
        setTimes(p => ({ ...p, verify: performance.now() - v0 })); setValid(ok)
      }
    } catch (e) {
      setError(errorText(e))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="space-y-4">
      <Segmented<DsaSet>
        label="Parameter set"
        value={set}
        onChange={reset}
        options={[{ value: '44', label: 'ML-DSA-44' }, { value: '65', label: 'ML-DSA-65' }, { value: '87', label: 'ML-DSA-87' }]}
      />
      <button type="button" onClick={() => run('keygen')} disabled={busy} className={primary}>
        Generate key pair
      </button>
      {keys && (
        <>
          {times.keygen !== undefined && <p className="text-xs text-slate-500">Key pair generated in {ms(times.keygen)}</p>}
          <Output label="Public key" bytes={keys.publicKey} format={format} />
          <Output label="Secret key" bytes={keys.secretKey} format={format} secret />
          <div>
            <label htmlFor="dsa-msg" className="block text-sm font-medium text-slate-300 mb-1.5">Message</label>
            <textarea
              id="dsa-msg"
              value={message}
              onChange={e => { setMessage(e.target.value); setValid(null) }}
              rows={3}
              className="w-full bg-slate-800 border border-slate-700 text-slate-100 placeholder-slate-500 rounded-lg px-4 py-3 font-mono text-sm focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-colors resize-none"
            />
          </div>
          <button type="button" onClick={() => run('sign')} disabled={busy} className={secondary}>
            Sign
          </button>
        </>
      )}
      {keys && sigText !== '' && (
        <>
          {times.sign !== undefined && <p className="text-xs text-slate-500">Signed in {ms(times.sign)}</p>}
          <div>
            <div className="flex items-center justify-between gap-3 mb-1.5">
              <label htmlFor="dsa-sig" className="text-sm font-medium text-slate-300">
                Signature <span className="font-normal text-slate-500">· {sigLength.toLocaleString('en-US')} bytes · {sigFormat === 'hex' ? 'hex' : 'Base64'}, editable</span>
              </label>
              <CopyButton text={sigText} />
            </div>
            <textarea
              id="dsa-sig"
              value={sigText}
              onChange={e => { setSigText(e.target.value); setValid(null) }}
              rows={5}
              spellCheck={false}
              className="w-full bg-slate-950 border border-slate-800 text-emerald-400 rounded-lg px-4 py-3 font-mono text-sm break-all focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-colors resize-y"
            />
            <p className="text-xs text-slate-500 mt-1">Change one character of the message or the signature, then verify again to see it fail.</p>
          </div>
          <button type="button" onClick={() => run('verify')} disabled={busy} className={secondary}>
            Verify
          </button>
        </>
      )}
      {valid !== null && (
        <div aria-live="polite" className="flex flex-wrap items-center gap-3">
          <Badge ok={valid} yes="Signature valid" no="Signature invalid" />
          {times.verify !== undefined && <span className="text-xs text-slate-500">Verified in {ms(times.verify)}</span>}
        </div>
      )}
      {error && <p role="alert" className="text-sm text-red-400">{error}</p>}
    </div>
  )
}

export function PQKeyTool() {
  const [tab, setTab] = useState<Tab>('kem')
  const [format, setFormat] = useState<Format>('hex')

  return (
    <div className="bg-slate-900 border border-slate-700 rounded-xl p-5 sm:p-6 space-y-5">
      <div role="tablist" aria-label="Algorithm" className="grid grid-cols-2 gap-1 bg-slate-950 border border-slate-800 rounded-lg p-1">
        {([['kem', 'ML-KEM (encryption)'], ['dsa', 'ML-DSA (signatures)']] as const).map(([t, label]) => (
          <button
            key={t}
            role="tab"
            aria-selected={tab === t}
            onClick={() => setTab(t)}
            className={`py-2 rounded-md text-sm font-medium transition-colors cursor-pointer ${
              tab === t ? 'bg-slate-800 text-slate-100' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="flex items-start gap-2 bg-amber-950 border border-amber-700 rounded-lg px-4 py-3 text-amber-300 text-sm">
        <AlertTriangle size={16} className="shrink-0 mt-0.5" aria-hidden="true" />
        <span>Demo/testing only. Never use keys generated in a web page for production. Everything runs in your browser; nothing is sent to a server.</span>
      </div>

      <Segmented<Format>
        label="Output format"
        value={format}
        onChange={setFormat}
        options={[{ value: 'hex', label: 'Hex' }, { value: 'base64', label: 'Base64' }]}
      />

      {/* Both panels stay mounted so switching tabs keeps their results */}
      <div hidden={tab !== 'kem'}><KemPanel format={format} /></div>
      <div hidden={tab !== 'dsa'}><DsaPanel format={format} /></div>
    </div>
  )
}
