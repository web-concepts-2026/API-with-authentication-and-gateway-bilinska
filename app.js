import Fastify from 'fastify';
import staticFastify from '@fastify/static'
import path from 'node:path'
import {generateJWT, parseToken, validateToken} from './JWT.js'

const TOKEN_SECRET = 'dkjfshdkjfhksdhkfjhsdkjf'
export function buildApp(config = {}){
    const {
        tokenSecret,
        authLogin,
        authPassword,
        productsApiUrl = 'https://http-api-1.zavhorodnii.org/api/products',
        logger = false
    } = config
    const fastify = Fastify({ logger: config.logger })
    //static plagin
    fastify.register(staticFastify, {
        root: path.join(import.meta.dirname, 'public')})
    
    //POST /auth; GET api/products
    fastify.addHook('onRequest', async function(request, reply){
        if(!request.url.startsWith('/api/')){
            return 
        }
        try{
            const authHeader = request.headers.authorization
            const token = parseToken(authHeader ?? '')
            if(!validateToken(token, tokenSecret)){
                return reply.code(401).send('Forbiden')
            }
        }
        catch(e){
            return reply.code(401).send(e.message)
        }
    })

    fastify.post('/auth', function(request, reply) {
        const {login, password} = request.body ?? {}
        if(typeof(login) !== 'string' || typeof(password) !== 'string'){
            return reply.code(400).send('Bad request: login and password required') 
        }
        if(login === authLogin && password === authPassword){
            // generate JWT
            const token = generateJWT(login, tokenSecret)
            return reply.code(200).send({ token })
        }
        return reply.code(401).send('Not authenticated')
    })

    fastify.get('/api/products', async function (request, reply){
        const {page = 1, limit = 10} = request.query
        const url = new URL(productsApiUrl)
        url.searchParams.set('page', page)
        url.searchParams.set('limit', limit)

        const response = await fetch(url)
        if(!response.ok){
            return reply.code(response.status).send('External API error')
        }
        const data = await response.json()
        return reply.send(data)
    })
    return fastify
}