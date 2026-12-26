// The browser of every tool, started in one place. What the card needs to be told is said here and nowhere else: when it
// changes, it changes for all of them.
import {chromium} from 'playwright-core'
const card=['--use-angle=vulkan','--enable-gpu','--ignore-gpu-blocklist']
/** A browser that draws on the real card. */
export const chrome=(more=[])=>chromium.launch({channel:'chromium',args:[...card,...more]})
/** One that only looks at pictures: compares, joins, measures them. */
export const plain=()=>chromium.launch({channel:'chromium'})
