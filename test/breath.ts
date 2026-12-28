/**
 * Run after every test there is: a moment for whatever is waiting to be heard. Most tests here never wait for anything,
 * so a file of them holds its worker from end to end, and Vitest gives up on a worker it has not been able to answer for
 * a minute: every test passes, and the run fails. The one that draws every level is twenty seconds here and over a
 * minute on GitHub, which is where that was met.
 */
import { afterEach } from 'vitest';

afterEach(() => new Promise<void>((heard) => void setImmediate(heard)));
