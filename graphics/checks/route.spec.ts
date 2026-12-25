import { expect, it } from 'vitest'
import {areas,stars} from '../berry/game/route'
import {closest,distance} from '../src/gameplay/atlas'
import { mapX, mapY } from '../berry/ui/chart'

it('joins the seven places in world space, with three optional seeds off the road', () => {
  expect(areas.length).toBe(7)
  for (const [i,a] of areas.entries()) {
    if(i)expect(a.route[0]).toEqual(areas[i-1].route.at(-1))
    expect(closest(a.route,...a.mark)).toBeLessThan(4)
    for(const [x,y] of a.route){
      expect(mapX(x)).toBeGreaterThan(25)
      expect(mapY(y)).toBeGreaterThan(25)
      expect(Math.max(mapX(x),mapY(y))).toBeLessThan(905)
    }
  }
  for (const [i,section] of [1,3,5].entries()){
    const s=stars[i]
    expect(Math.min(...areas[section].branches.map(b=>closest(b,...s)))).toBe(0)
    expect(distance(s,areas[section].route[0])).toBeGreaterThan(6)
  }
})
