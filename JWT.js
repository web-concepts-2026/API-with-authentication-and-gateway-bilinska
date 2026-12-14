import { createHmac } from "node:crypto"

//15 min TTL
const TOKEN_TTL_SECONDS = 15*60

export function generateJWT(userLogin, secret, now = nowSeconds()){
    const header = {
        alg : "HS256",
        typ : "JWT"
    }
    const payload = {
        login: userLogin,
        admin: true,
        iat: now,
        exp: now + TOKEN_TTL_SECONDS
    }
    const tokenWithoutSignature = `${toBase64URL(header)}.${toBase64URL(payload)}`
    const signature = createHmac('sha256', secret).update(tokenWithoutSignature).digest('base64url')
    return `${tokenWithoutSignature}.${signature}`
}

export function toBase64URL(jsonObject){
    const asString = JSON.stringify(jsonObject)
    return Buffer.from(asString).toString('base64url')
}
export function fromBase64URLtoJSON(base64URLString){
    try{
        const asJsonString = Buffer.from(base64URLString, 'base64url').toString('utf8');
        return JSON.parse(asJsonString)
    }
    catch{
        return
    }
  
}

export function parseToken(header){
    if(!header || typeof(header) != 'string'){
        throw new Error('Authorization header is missing')
    }
    const [type, token] = header.split(' ')
    if(type !== 'Bearer' || type === undefined){
        throw Error('Unsupported token')
    }
    if(!token){
        throw Error('Token is empty')
    }

    return token
}

export function validateToken(token, secret, now = nowSeconds()){
    //type
    if(typeof(token) !== 'string'){
        return false
    }

    const parts = token.split('.')
    //every part is present
    const header = parts[0]
    const payload= parts[1]
    const signature = parts[2]
    if(parts.length != 3 || !header || !payload || !signature){
        return false
    }

    const newSignature = createHmac('sha256', secret).update(`${header}.${payload}`).digest('base64url') 
    if(signature !== newSignature){
        return false
    }

    const payloadJson = fromBase64URLtoJSON(payload)
    if(!payloadJson || typeof(payloadJson) !== 'object'){
        return false
    }
    if(typeof(payloadJson.exp) !== 'number'){
        return false
    }
    const isExp = payloadJson.exp <= now
    if(isExp){
        return false
    }
    return true
}

export function unpackPayload(token, secret, now = nowSeconds()){
    if(!validateToken(token, secret, now)){
        throw Error('Token is invalid')
    }
    const[header, payload, signature] = token.split('.')
    return fromBase64URLtoJSON(payload)
}

function nowSeconds(){
    return Math.floor(Date.now() / 1000)
}
