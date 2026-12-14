import { describe, it, expect } from '@jest/globals'
import {generateJWT, parseToken, validateToken, unpackPayload, fromBase64URLtoJSON, toBase64URL}  from '../JWT.js'

//Arrange
const LOGIN = 'login-test'
const SECRET = 'secret-test'
const NOW = 1

describe('generateJWT', () => {
    describe('when the login and secret are valid', () =>{
        it('should return a valid token with 3 parts', () =>{
            //Act
            const token = generateJWT(LOGIN, SECRET, NOW)

            //Assert
            const isValide = validateToken(token, SECRET, NOW)
            expect(isValide).toBe(true)
            expect(token.split('.')).toHaveLength(3)
            
        })
        it('should encode payload and header correctly', () =>{
            const token = generateJWT(LOGIN, SECRET, NOW)
            const [header, payload, signature] = token.split('.')

            expect(fromBase64URLtoJSON(header)).toEqual({
                alg : "HS256",
                typ : "JWT"
            })
            expect(fromBase64URLtoJSON(payload)).toEqual({
                login: LOGIN,
                admin: true,
                iat: NOW,
                exp: NOW + (15*60)
            })
    })})
    describe('when called twice with the same input', () => {
    it('should return identical tokens', () => {
        const token1 = generateJWT(LOGIN, SECRET, NOW)
        const token2 = generateJWT(LOGIN, SECRET, NOW)

        expect(token1).toBe(token2)
        })
    })
    
})



describe('validateToken', () => {

    describe('when the token is valide and not expired', () => {
        it('returns true', () => {
            const token = generateJWT(LOGIN, SECRET, NOW)
            const isValide = validateToken(token, SECRET, NOW + (15*60 - 1))
            expect(isValide).toBe(true)
        })
    })
    describe('when the token is expired', () => {
        it('returns false', () => {
            const token = generateJWT(LOGIN, SECRET, NOW)
            const isValide = validateToken(token, SECRET, NOW + (15*60))
            expect(isValide).toBe(false)
        })
    })
    describe('when the secret is incorrect', () =>{
        it('returns false', () => {
            const token = generateJWT(LOGIN, SECRET, NOW)
            const wrongSecret = 'wrong-secret'
            const isValide = validateToken(token, wrongSecret, NOW)
            expect(isValide).toBe(false)
        })
    })
    describe('when the payload is tempered with', () => {
        it('returns false', () => {
            const token = generateJWT(LOGIN, SECRET, NOW)
            const [header, payload, signature] = token.split('.')
            const wrongPayload = {
                login: 'other-login',
                admin: true,
                iat: NOW,
                exp: NOW + 1000
            }
            const tamperedToken = `${header}.${toBase64URL(wrongPayload)}.${signature}`
            const isValide = validateToken(tamperedToken, SECRET, NOW)
            expect(isValide).toBe(false)

        })
    })
    describe('when the token has wrong format', () => {
        describe('only two parts', () => {
            it('returns false', () => {
                const token = 'header.payload'
                const isValide = validateToken(token, SECRET, NOW)
                expect(isValide).toBe(false)
            })
        })
        describe('token is null', () => {
            it('returns false', () => {
                const token = null
                const isValide = validateToken(token, SECRET, NOW)
                expect(isValide).toBe(false)
            })
        })
        
    })
})

describe('parseToken', () => {
    describe('when Authorization header contains a Bearer token', () => {
        it('should return the extracted token', () => {
            const authorizationHeader = 'Bearer header.payload.signature'

            const token = parseToken(authorizationHeader)
            expect(token).toBe('header.payload.signature')
        })
        
        
    })
    describe('when Authorization header is missing', () => {
        it('should throw an error', () => {
            const authorizationHeader = ''
            expect(() => parseToken(authorizationHeader)).toThrow('Authorization header is missing')
        })
    })
    describe('when a scheme is not Bearer', () => {
        it('should throw an error', () => {
            const authorizationHeader = 'Some header.payload.signature'
            expect(() => parseToken(authorizationHeader)).toThrow('Unsupported token')
  
        })
    })
    describe('when a token not empty', () => {
        it('should throw an error', () => {
            const authorizationHeader = 'Bearer '
            expect(() => parseToken(authorizationHeader)).toThrow('Token is empty')
  
        })
    })
})

describe('unpackPayload', () => {
    describe('when the token is valid', () => {
        it('should return decoded payload', () =>{
            const token = generateJWT(LOGIN, SECRET, NOW)
            const unpackedPayload = unpackPayload(token, SECRET, NOW)

            expect(unpackedPayload).toEqual({
                login: LOGIN,
                admin: true,
                iat: NOW,
                exp: NOW + (15*60)
            })
        })
    })

})
