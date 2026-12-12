import test from 'node:test';
import assert from 'node:assert/strict';
import {commands,searchCommands} from './search.mjs';
test('empty query lists all tools',()=>assert.deepEqual(searchCommands('  '),commands));
test('matches case-insensitive multiple keywords',()=>assert.equal(searchCommands('POSTGRESQL lsn')[0].path,'wal-inspector/'));
test('matches cluster alias',()=>assert.equal(searchCommands('cluster')[0].path,'replica-observatory/'));
test('unknown query returns no commands',()=>assert.deepEqual(searchCommands('unknown'),[]));
