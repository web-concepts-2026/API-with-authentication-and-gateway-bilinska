
import { buildApp } from "./app.js"
//import { generateJWT, validateToken } from "./JWT"
const config = {
    logger: true,
    tokenSecret: process.env.JWT_SECRET,
    authLogin: process.env.AUTH_LOGIN,
    authPassword: process.env.AUTH_PASSWORD,
    productsApiUrl: process.env.EXTERNAL_API_URL
}

if (!config.tokenSecret || !config.authLogin || !config.authPassword) {
    throw new Error('Missing required environment variables: TOKEN_SECRET, AUTH_LOGIN, AUTH_PASSWORD')
}

const app = buildApp(config)
await app.listen({ port: 3000 })
