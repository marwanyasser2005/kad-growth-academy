import test from "node:test";
import assert from "node:assert/strict";
import {hashPassword,verifyPassword,validPassword,temporaryPassword,validEmail,csrfFor,safeEqual,sha256,parseCookies,safeText,createLimiter} from "../backend/security.mjs";

test("team passwords use salted scrypt hashes",async()=>{
 const first=await hashPassword("Strong-password-27!"),second=await hashPassword("Strong-password-27!");
 assert.match(first,/^scrypt\$32768\$8\$1\$/);assert.notEqual(first,second);
 assert(await verifyPassword("Strong-password-27!",first));assert(!await verifyPassword("wrong-password",first));assert(!await verifyPassword("x","broken"));
});
test("password policy requires length, a letter, a number and a symbol",()=>{
 assert(validPassword("Strong-password-27!"));assert(validPassword("كلمة-مرور-طويلة-27"));
 for(const weak of ["short!2","longpasswordwithoutnumber!","LongPasswordWithoutSymbol27","123456789012!",null])assert(!validPassword(weak));
});
test("temporary passwords are unique and meet the policy",()=>{
 const values=Array.from({length:50},temporaryPassword);assert(values.every(validPassword));assert.equal(new Set(values).size,50);
});
test("helpers hash tokens, tolerate malformed cookies and bound text",()=>{
 assert.notEqual(sha256("token"),sha256("other"));assert.notEqual(csrfFor("a"),csrfFor("b"));
 assert(safeEqual("abc","abc"));assert(!safeEqual("abc","abcd"));
 assert.deepEqual(parseCookies("a=1; kad_session=abc%20123; bad=%E0%A4%A"),{a:"1",kad_session:"abc 123",bad:"%E0%A4%A"});
 assert.equal(safeText("  content  ",20),"content");assert.equal(safeText("x".repeat(30),10).length,10);
 assert(validEmail("a.b@company.example"));for(const bad of ["a@b","a b@c.co","a@c.co,b@d.co",""])assert(!validEmail(bad));
});
test("limiter blocks after its limit, clears and expires",async()=>{
 const limiter=createLimiter();limiter.hit("k",60000);assert(!limiter.blocked("k",2));limiter.hit("k",60000);assert(limiter.blocked("k",2));
 limiter.clear("k");assert(!limiter.blocked("k",2));
 limiter.hit("short",5);await new Promise(r=>setTimeout(r,15));assert(!limiter.blocked("short",1));
});
