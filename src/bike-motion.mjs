import {pose,unit} from './walk-motion.mjs';

// Keep Saturday's path in illustration coordinates. Both cameras sample
// the same travelled distance, including the roll to a stop before the hood.
export function bikeMotion(take,t){
 const halt=take==='sHalt',scale=.785;
 const travel=take==='sIntro'?303*(t-1):halt?98*(1-(1-unit(t/.82))**2):
              take==='sPass'?563*t:563+418*t;
 // Match the heel strike at the start of the final 76 cm of the stopping gait.
 const phase=(travel-98)/scale+76;
 const brakeAt=.82*(1-Math.sqrt(76*scale/98));
 const step=halt&&t>=brakeAt?pose('mHalt',(t-brakeAt)/(1-brakeAt)):
                               pose('mPass',((phase%132+132)%132)/470);
 const d=239+travel;
 return {step,scale,x:952-d,wheel:d/scale,topX:687-travel*(halt?83/98:483/563)};
}
