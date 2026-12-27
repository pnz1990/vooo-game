import {play} from '../src/level/play'
import {Trial} from './trial'
import {decorate} from './figures'

play(store=>new Trial(store),decorate)
