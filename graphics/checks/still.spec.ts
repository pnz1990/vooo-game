import {describe,expect,it} from 'vitest'
import * as T from 'three'
import {celPaint} from '../src/cast/paint'
import {material} from '../src/render/surface'
import {bow} from '../src/render/shy'
import {cellsOf,clusters,holdsStill} from '../src/gpu/clusters'

describe('Who holds still is looked at piece by piece',()=>{
   const paint=()=>celPaint({},'')
   it('knows the paint of most things by its text, and whoever sways as well',()=>{
      expect(holdsStill(paint())).toBe(true)
      const sways=paint();sways.vertexShader=sways.vertexShader.replace('C=color','transformed.x+=sin(t);C=color')
      expect(holdsStill(sways)).toBe(false)
      expect(holdsStill(bow(material({},'')))).toBe(false)
   })
   it('does not count on a paint it may only wear later',()=>{
      const o=new T.Mesh(new T.BoxGeometry(),paint()),sways=paint();sways.vertexShader=sways.vertexShader.replace('C=color','transformed.x+=sin(t);C=color')
      expect(cellsOf(o)?.margin).toBeGreaterThan(0)
      o.userData.paints=[sways];expect(cellsOf(o)).toBeUndefined()
   })
   it('leaves every triangle in its place in the row, for some lie flat upon others',()=>{
      const g=new T.PlaneGeometry(40,40,40,40),o=new T.Mesh(g,paint()),{index,boxes}=clusters(g,cellsOf(o),o.matrixWorld)
      expect([...index]).toEqual([...g.index!.array]);expect(boxes.length/8).toBeGreaterThan(20)
   })
})
