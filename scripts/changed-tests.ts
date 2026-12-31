import { execFileSync } from 'node:child_process';
import { startVitest } from 'vitest/node';

const git = (...args: string[]) => execFileSync('git', args, { encoding: 'utf8' }).trim();
// a ticket branch is <phase branch>-<NN>-<slug>
const phase = /^(.+?)-\d+-[a-z]/.exec(git('branch', '--show-current'))?.[1];
const base = phase ?? 'revamp';
git('rev-parse', '--verify', `${base}^{commit}`);
console.log(`unit tests that the changes since ${base} touch, committed or not`);
// shortcut: follows imports only, so a file that a test reads another way is missed; check:all runs every test
const vitest = await startVitest('test', [], { run: true, changed: base });
await vitest.close();
