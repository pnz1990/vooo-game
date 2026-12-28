const ink=(path:string,size=24)=>`<svg width="${size}" height="${size}" viewBox="0 0 32 32" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" fill="none" aria-hidden="true">${path}</svg>`

export const glyph={
  heart:ink('<path d="M16 28C11 23 2 18 2 10.5S11 1 16 7C21 1 30 3 30 10.5S21 23 16 28Z" fill="currentColor" stroke="#ffd8a5" stroke-width="1.8"/><path d="M6 11 Q6 7 10 7" stroke="#ffe5b9"/>',29),
  gem:ink('<path fill="#4fc997" stroke="#daffd0" d="M6 11L11 4H21L26 11L16 29Z"/><path d="M7 11H25L16 27Z" fill="#238c81" stroke="none"/><path fill="#a6ffd2" stroke="none" d="M11 11L16 4L21 11L16 27Z"/>',22),
  seed:ink('<path fill="currentColor" stroke="#fff4c4" d="M16 2L20 11L30 12L22 19L24.5 29L16 24L7.5 29L10 19L2 12L12 11Z"/><path d="M13 19Q12 13 20 12Q20 19 13 19Z" fill="#9a622d" stroke="none"/>',21),
  map:ink('<path d="M3 7L11 4L21 8L29 5V25L21 28L11 24L3 27ZM11 4V24M21 8V28"/><path d="M6 15Q12 10 16 17T26 16" stroke-width="1.65" stroke-dasharray="1 3"/>'),
  pause:ink('<path stroke-width="4" d="M11 7V25M21 7V25"/>'),
  forward:ink('<path d="M5 16H28L19 8M28 16L19 24M4 12Q13 12 16 16" />'),
  back:ink('<path d="M24 7L7 24M7 7L24 24"/>'),
  jump:ink('<path d="M6 15L16 5L26 15M6 26L16 16L26 26" stroke-width="3.5"/>',34),
  act:ink('<path d="M15 2Q18 14 30 15Q18 18 15 30Q13 18 2 15Q13 14 15 2" fill="currentColor"/><path d="M26 2V9M22 5H29"/>'),
  dash:ink('<path d="M7 8L15 16L7 24M17 8L25 16L17 24" stroke-width="2.9"/>'),
  pip:ink('<path d="M9 15C1 16 -2 3 6 7L11 12M23 15C31 16 34 3 26 7L21 12M16 9Q16 2 23 2Q22 6 17 6"/><ellipse cx="16" cy="19" rx="8" ry="9"/><path d="M13 17V18M19 17V18M14 22Q16 24 18 22"/>'),
  guard:ink('<path d="M16 3L27 8Q28 22 16 29Q4 22 5 8ZM16 4V28M10 12H22"/>'),
  tool:ink('<path d="M16 30V19M16 19Q7 17 7 6M16 19Q25 17 25 6" stroke-width="3.2"/><path d="M7 6Q16 13 25 6" stroke-width="1.6"/><circle cx="16" cy="8" r="3" fill="currentColor" stroke="none"/>'),
  moon:ink('<path d="M21 3A13.4 13.4 0 1 0 28 21A11 11 0 0 1 21 3Z" fill="currentColor" fill-opacity=".85"/><path d="M27 6Q30 8 30 12M25 10Q27 11 27 13" stroke-width="1.7"/>'),
  sword:ink('<path d="M27 4L13 18L11 21L14 19L28 5Z" fill="currentColor"/><path d="M8 17L15 24M11 21L5 27" stroke-width="3"/><path d="M19 12L16 9M22 9L20 6" stroke-width="1.7"/>'),
  anchor:ink('<circle cx="16" cy="6" r="3"/><path d="M16 9V28M10 13H22M5 19Q6 28 16 28Q26 28 27 19M5 19L2.6 22.6M5 19L9 21.6M27 19L29.4 22.6M27 19L23 21.6" stroke-width="2.6"/>'),
  parasol:ink('<path d="M3 16Q5 5 16 4Q27 5 29 16Q24 12.6 20.4 16Q16 12.4 11.6 16Q8 12.6 3 16Z" fill="currentColor" fill-opacity=".85"/><path d="M16 14V26Q16 29 13 28.6" stroke-width="2.4"/>'),
  gleam:ink('<circle cx="16" cy="16" r="5.4" fill="currentColor"/><path d="M16 2.6V7M16 25V29.4M2.6 16H7M25 16H29.4M6.5 6.5L9.6 9.6M22.4 22.4L25.5 25.5M25.5 6.5L22.4 9.6M9.6 22.4L6.5 25.5" stroke-width="2.6"/>'),
  lens:ink('<path d="M3 15Q3 8 9 8Q15 8 15 15Q15 22 9 22Q3 22 3 15ZM17 15Q17 8 23 8Q29 8 29 15Q29 22 23 22Q17 22 17 15Z" fill="currentColor" fill-opacity=".25"/><path d="M14.6 13Q16 11.6 17.4 13M3 14L1 11M29 14L31 11M6 13Q7 11 9 11M20 13Q21 11 23 11"/>'),
  bubble:ink('<circle cx="16" cy="16" r="12.5"/><path d="M8.6 13Q10 8.6 14.4 7.4" stroke-width="2.6"/><path d="M22 23.4Q24 22 24.8 19.6" stroke-width="1.7"/><path d="M16 12L17.4 15L20.6 15.3L18.2 17.4L19 20.6L16 18.9L13 20.6L13.8 17.4L11.4 15.3L14.6 15Z" fill="currentColor" stroke="none"/>'),
  music:ink('<path d="M12 23V9L26 5V19M12 13L25 9"/><g fill="currentColor"><ellipse cx="8" cy="24" rx="4" ry="3"/><ellipse cx="22" cy="20" rx="4" ry="3"/></g>'),
  lamp:ink('<path d="M10 11H22L24 25H8Z" fill="currentColor" fill-opacity=".34"/><path d="M12 11Q12 5 16 5T20 11M7 25H25M16 5V2"/><path d="M16 14Q19.6 18 16 22Q12.4 18 16 14" fill="currentColor"/>',21),
  shut:ink('<path d="M8 14H24V27H8Z" fill="currentColor" fill-opacity=".3"/><path d="M11 14V10Q11 5 16 5T21 10V14M16 19V22"/>',21),
  world:ink('<path d="M3 24Q8 20 12 24T21 24T29 23"/><path d="M5 19Q9 9 14 13Q17 4 21 11Q25 10 27 18" fill="currentColor" fill-opacity=".3"/>'),
  arrow:ink('<path d="M16 2L25 27L16 21L7 27Z" fill="currentColor" stroke="#ffe693" stroke-width="1.5"/><path d="M16 4V20L9 24Z" stroke="none" fill="white"/>',21)
}

// Four petals of a heart, as many of them filled as have been found.
export const quarters=(n:number)=>ink([0,90,180,270].map((a,i)=>`<path transform="rotate(${a} 16 16)" d="M16 15.4C10 11 9.6 2.6 13.6 2.6Q15.6 2.6 16 5.2Q16.4 2.6 18.4 2.6C22.4 2.6 22 11 16 15.4Z" fill="${i<n?'#ff7f93':'#14303c88'}" stroke="${i<n?'#ffe3d6':'#ffe3d6a0'}" stroke-width="1.3"/>`).join(''),25)
export const flask=(full:unknown)=>ink(`<path d="M13 5H19V9Q19 11.4 21.4 13.4Q27 18 24.4 24.6Q21.6 29 16 29Q10.4 29 7.6 24.6Q5 18 10.6 13.4Q13 11.4 13 9Z" fill="${full?'#4cc8cf':'#14303c88'}" stroke="#e9fff4" stroke-width="1.5"/><path d="M12.4 3.6H19.6" stroke="#e9b04a" stroke-width="3"/>${full?'<path d="M10.6 20Q10.4 24.6 14.4 26" stroke="#eafffb" stroke-width="1.6"/>':''}`,23)

export const closed=ink('<path d="M4 14Q4 6 16 6T28 14V26H4Z" fill="#8a4a2c" stroke="#ffd98a" stroke-width="1.8"/><path d="M4 15H28" stroke="#ffd98a" stroke-width="1.8"/><path d="M13 13H19V19H13Z" fill="#ffc45d" stroke="none"/>',22)
// A spray of three berries and two stems with a falling pair of notes.
export const crest=`<svg class="crest" viewBox="-124 -3 248 53" fill="currentColor" aria-hidden="true">
 <g id="side"><path d="M-11 30Q-43 21 -78 31Q-104 39 -122 33Q-103 36 -79 30Q-43 18 -11 30Z"/>
 <path d="M-34 25Q-52 24 -56 12Q-41 12 -34 25M-61 26Q-72 26 -78 18Q-70 17 -61 26M-51 27Q-62 41 -80 39Q-67 28 -51 27M-18 29Q-28 42 -43 39Q-34 29 -18 29"/>
 <path d="M-13 24Q-23 5 -37 9Q-31 18 -13 24M-85 33Q-94 41 -107 40Q-93 33 -85 33"/><circle cx="-86" cy="24" r="2.3"/><circle cx="-51" cy="40" r="1.4"/></g>
 <use href="#side" transform="scale(-1 1)"/>
 <path d="M-1 18Q-6 7 4 0Q7 11 -1 18M2 21Q8 11 14 13Q12 19 2 21M-3 21Q-12 21 -13 12Q-9 11 -3 21"/>
 <circle cx="-5.8" cy="28" r="5"/><circle cx="5.8" cy="28" r="5"/><path d="M0 32L6 38L0 47L-6 38Z"/>
</svg>`
