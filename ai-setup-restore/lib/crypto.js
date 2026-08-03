// AI Express — 클라이언트(로컬) 사이드 암호화
// 서버는 이 모듈을 절대 쓰지 않는다 — 오직 로컬 스킬(save/restore)에서만 사용.
// 패스프레이즈는 서버로 절대 전송하지 않고, spec.json이나 메모리 어디에도 저장하지 않는다.

const crypto = require('crypto')

const KDF_KEYLEN = 32 // AES-256
// N=16384(Node 기본값)는 오프라인 브루트포스 방어로는 약한 편.
// 로컬에서 저장/복원 때 딱 한 번만 도는 연산이라 시간 여유가 있어 N을 올림 (약 0.3~0.5초 소요, 메모리 ~128MB).
// 이 파라미터는 암호화 시점에 암호문 묶음 안에 그대로 기록해서(scryptN/scryptR/scryptP),
// 나중에 기본값을 또 바꿔도 예전에 암호화해둔 데이터는 그때 쓰인 파라미터로 복호화되게 한다.
const DEFAULT_KDF_PARAMS = { N: 131072, r: 8, p: 1 }
const SCRYPT_MAXMEM = 256 * 1024 * 1024

function deriveKey(passphrase, salt, params) {
  return crypto.scryptSync(passphrase, salt, KDF_KEYLEN, { ...params, maxmem: SCRYPT_MAXMEM })
}

/**
 * specObj를 패스프레이즈로 암호화한다.
 * 반환값은 서버에 그대로 저장해도 안전한 (암호문 + 복호화에 필요한 공개 파라미터) 묶음.
 * salt/iv/authTag/scrypt 파라미터는 비밀이 아님 — 패스프레이즈 없이는 이것만으로 복호화 불가능.
 */
function encryptSpec(specObj, passphrase) {
  const salt = crypto.randomBytes(16)
  const iv = crypto.randomBytes(12)
  const kdfParams = DEFAULT_KDF_PARAMS
  const key = deriveKey(passphrase, salt, kdfParams)

  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv)
  const plaintext = Buffer.from(JSON.stringify(specObj), 'utf8')
  const ciphertext = Buffer.concat([cipher.update(plaintext), cipher.final()])
  const authTag = cipher.getAuthTag()

  return {
    encVersion: 2,
    algorithm: 'aes-256-gcm-scrypt',
    scryptN: kdfParams.N,
    scryptR: kdfParams.r,
    scryptP: kdfParams.p,
    salt: salt.toString('base64'),
    iv: iv.toString('base64'),
    authTag: authTag.toString('base64'),
    ciphertext: ciphertext.toString('base64'),
  }
}

/**
 * encryptSpec()이 만든 묶음을 패스프레이즈로 복호화해서 원본 객체를 돌려준다.
 * 패스프레이즈가 틀리면 authTag 검증에서 예외가 발생한다 (조용히 틀린 값 반환 안 함).
 * encVersion 1(구버전, scrypt 파라미터가 묶음에 없던 시절)은 그 시절 기본값으로 폴백한다.
 */
function decryptSpec(encrypted, passphrase) {
  const salt = Buffer.from(encrypted.salt, 'base64')
  const iv = Buffer.from(encrypted.iv, 'base64')
  const authTag = Buffer.from(encrypted.authTag, 'base64')
  const ciphertext = Buffer.from(encrypted.ciphertext, 'base64')

  const kdfParams = encrypted.encVersion >= 2
    ? { N: encrypted.scryptN, r: encrypted.scryptR, p: encrypted.scryptP }
    : { N: 16384, r: 8, p: 1 } // encVersion 1 폴백

  const key = deriveKey(passphrase, salt, kdfParams)

  const decipher = crypto.createDecipheriv('aes-256-gcm', key, iv)
  decipher.setAuthTag(authTag)
  const plaintext = Buffer.concat([decipher.update(ciphertext), decipher.final()])
  return JSON.parse(plaintext.toString('utf8'))
}

module.exports = { encryptSpec, decryptSpec, deriveKey }
