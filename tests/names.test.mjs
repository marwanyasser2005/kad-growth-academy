import test from "node:test";
import assert from "node:assert/strict";
import {firstName,missingNames,nameFor,nameProblem,namesOf,tidyName} from "../src/core/names.mjs";

test("a single old name is filed under its own script",()=>{
  assert.deepEqual(namesOf({name:"منى سالم"}),{ar:"منى سالم",en:"",main:"منى سالم"});assert.deepEqual(namesOf({name:"Mona Salem"}),{ar:"",en:"Mona Salem",main:"Mona Salem"});
  assert.deepEqual(namesOf({name:"Mona",ar:"منى"}),{ar:"منى",en:"Mona",main:"Mona"});assert.deepEqual(missingNames(namesOf({name:"Mona"})),["ar"]);assert.deepEqual(missingNames(namesOf({})),["ar","en"]);
});
test("each language shows its own spelling and falls back to the other",()=>{
  const n=namesOf({ar:"منى سالم",en:"Mona Salem"});assert.equal(nameFor(n,"ar"),"منى سالم");assert.equal(nameFor(n,"en"),"Mona Salem");assert.equal(nameFor(namesOf({name:"Mona"}),"ar"),"Mona");assert.equal(nameFor(namesOf({}),"ar"),"");
});
test("wrong scripts, short names and hidden characters",()=>{
  assert.equal(nameProblem("Mona","ar"),"script");assert.equal(nameProblem("منى","en"),"script");assert.equal(nameProblem("م","ar"),"short");assert.equal(nameProblem("عبدالله O'Neil","ar"),"script");assert.equal(nameProblem("Jean-Luc O’Neil","en"),"");
  assert.equal(tidyName("  Mona\u202E  Salem\u200B "),"Mona Salem");assert.equal(tidyName("x".repeat(200)).length,80);
});
test("compound first names stay together in a greeting",()=>{
  for(const [full,first] of [["عبد الرحمن سالم","عبد الرحمن"],["نور الدين محمد","نور الدين"],["أبو بكر علي","أبو بكر"],["محمد علي","محمد"],["Abd El Rahman Salem","Abd El Rahman"],["Abdel Rahman Salem","Abdel Rahman"],["Nour El Din Mohamed","Nour El Din"],["Nour Eldin Mohamed","Nour Eldin"],["Mariam Ahmed","Mariam"],["Mona","Mona"],["",""]])assert.equal(firstName(full),first,full);
});

test("Mixed-script legacy names cannot become certificate spellings",()=>{assert.deepEqual(namesOf({name:"Mona منى",ar:"Mona منى"}),{ar:"",en:"",main:"Mona منى"});});
