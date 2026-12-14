import { describe, it, expect, jest, beforeEach, afterEach } from '@jest/globals'
import { buildApp } from '../app.js'
import { generateJWT } from '../JWT.js'


const TEST_CONFIG = {
    authLogin: 'test-login',
    tokenSecret:'test-secret',
    authPassword: 'test-password',
    productsApiUrl: 'https://http-api-1.zavhorodnii.org/api/products'
}


const originalFetch = globalThis.fetch
let app
beforeEach(() =>{
    app = buildApp(TEST_CONFIG)
})
afterEach(async () => {
    globalThis.fetch = originalFetch
    await app.close()
})

describe('POST /auth', () => {
    describe('when the login and password are valid', () => {
        it('should return code 200',async () => {
            const credentials = {
                login: TEST_CONFIG.authLogin,
                password: TEST_CONFIG.authPassword
            }
            const response = await app.inject({
                method: 'POST',
                url: '/auth',
                payload: credentials
            })
            expect(response.statusCode).toBe(200)
        })
    })
    describe('when the login and password are not valid', () => {
        it('should return code 401',async () => {
             const credentials = {
                login: TEST_CONFIG.authLogin,
                password: 'wrong-password'
            }
            const response = await app.inject({
                method: 'POST',
                url: '/auth',
                payload: credentials
            })
            expect(response.statusCode).toBe(401)
            
        })
    })
    describe('when the login or password is missing', () => {
        it('should return code 400',async () => {
             const credentials = {
                login: TEST_CONFIG.authLogin,
            }
            const response = await app.inject({
                method: 'POST',
                url: '/auth',
                payload: credentials
            })
            expect(response.statusCode).toBe(400)
            
        })
    })
})

describe('GET api/products', () => {
    describe('when authorization header is missing', () => {
        it('should return code 401 and not do fetch', async () => {
            const fetchMock =  jest.fn()
            globalThis.fetch = fetchMock
            const response = await app.inject({
                method: 'GET',
                url: '/api/products',
            })

            expect(response.statusCode).toBe(401)
            expect(fetchMock).not.toHaveBeenCalled()
        })
    })
     describe('when the token is expired', () => {
        it('should return code 401 and not do fetch', async () => {
            const fetchMock =  jest.fn()
            globalThis.fetch = fetchMock
            const expiredToken = generateJWT('test', TEST_CONFIG.tokenSecret, 1)

            const response = await app.inject({
                method: 'GET',
                url: '/api/products',
                headers: {
                    authorization: `Bearer ${expiredToken}`
                }
            })

            expect(response.statusCode).toBe(401)
            expect(fetchMock).not.toHaveBeenCalled()
        })
    })
     describe('when the token is valid', () => {
        it('should return products from stubbed fetch', async () => {
            const fakeProducts = {
                data: [{ id: 1, name: 'Keyboard', price: 99 }],
                total: 1
            }
            
            const fetchMock =  jest.fn(async () => ({
                ok: true,
                status: 200,
                json: async () => fakeProducts
            })
            )
            globalThis.fetch = fetchMock
            const token = generateJWT('test', TEST_CONFIG.tokenSecret)

            const response = await app.inject({
                method: 'GET',
                url: '/api/products',
                headers: {
                    authorization: `Bearer ${token}`
                }
            })
            expect(response.statusCode).toBe(200)
            expect(response.json()).toEqual(fakeProducts)
        })
        it('hould use default params page = 1 and limit = 10, if query params are not specified',async () => {
            const fakeProducts = {
                data: [{}]
            }
            
            const fetchMock =  jest.fn(async () => ({
                ok: true,
                status: 200,
                json: async () => fakeProducts
            })
            )
            globalThis.fetch = fetchMock
            const token = generateJWT('test', TEST_CONFIG.tokenSecret)

            const response = await app.inject({
                method: 'GET',
                url: '/api/products',
                headers: {
                    authorization: `Bearer ${token}`
                }
            })
            const calledUrl = fetchMock.mock.calls[0][0]
            expect(response.statusCode).toBe(200)
            expect(calledUrl.searchParams.get('page')).toBe('1')
            expect(calledUrl.searchParams.get('limit')).toBe('10')
        })
    })
    describe('when External API returns error', () => {
        it('messages about External error', async () => {
            const fakeProducts = {
                data: []
            }
            
            const fetchMock =  jest.fn(async () => ({
                ok: false,
                status: 502,
                json: async () => fakeProducts
            })
            )
            globalThis.fetch = fetchMock
            const token = generateJWT('test', TEST_CONFIG.tokenSecret)

            const response = await app.inject({
                method: 'GET',
                url: '/api/products',
                headers: {
                    authorization: `Bearer ${token}`
                }
            })
            expect(response.statusCode).toBe(502)
            expect(response.body).toBe('External API error')
            
        })
    })

})
