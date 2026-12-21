// A day on the mountain lasts twenty minutes and spends four of them in the
// dark. The climb starts in the afternoon with the sun off the left shoulder.
const cycle=1200,dawn=5.6,dusk=19,opening=14.3
const first=.8*(opening-dawn)/(dusk-dawn)
export function hourAt(clock:number){
   const f=(clock/cycle+first)%1
   return (f<.8?dawn+f/.8*(dusk-dawn):dusk+(f-.8)/.2*(24-dusk+dawn))%24
}
