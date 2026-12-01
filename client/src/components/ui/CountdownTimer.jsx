import { useState, useEffect } from 'react';
import { Timer } from 'lucide-react';

const CountdownTimer = ({ endTime, message }) => {
   const [timeLeft, setTimeLeft] = useState({
      days: 0,
      hours: 0,
      minutes: 0,
      seconds: 0
   });

   useEffect(() => {
      const target = new Date(endTime).getTime();

      const update = () => {
         const now = new Date().getTime();
         const distance = target - now;

         if (distance < 0 || Number.isNaN(distance)) {
            setTimeLeft({ days: 0, hours: 0, minutes: 0, seconds: 0 });
            return false;
         }
         setTimeLeft({
            days: Math.floor(distance / (1000 * 60 * 60 * 24)),
            hours: Math.floor((distance % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60)),
            minutes: Math.floor((distance % (1000 * 60 * 60)) / (1000 * 60)),
            seconds: Math.floor((distance % (1000 * 60)) / 1000)
         });
         return true;
      };

      update();
      const interval = setInterval(() => {
         if (!update()) clearInterval(interval);
      }, 1000);

      return () => clearInterval(interval);
   }, [endTime]);

   return (
      <div className="border border-white/15 p-4 bg-[#1C1C1C] flex flex-col sm:flex-row items-center justify-between gap-3">
         <div className="flex items-center gap-2.5">
            <Timer size={16} className="text-[#D71920]" />
            <p className="text-xs font-bold uppercase tracking-[0.14em] text-white">
               {message || "Limited Time Offer"}
            </p>
         </div>

         <div className="flex items-center gap-2">
            <TimeUnit value={timeLeft.days} label="D" />
            <span className="text-white/30 font-bold">:</span>
            <TimeUnit value={timeLeft.hours} label="H" />
            <span className="text-white/30 font-bold">:</span>
            <TimeUnit value={timeLeft.minutes} label="M" />
            <span className="text-white/30 font-bold">:</span>
            <TimeUnit value={timeLeft.seconds} label="S" />
         </div>
      </div>
   );
};

const TimeUnit = ({ value, label }) => (
   <div className="flex items-baseline gap-1 bg-[#161616] px-2.5 py-1 border border-white/15">
      <span className="text-sm font-extrabold tabular-nums text-white">
         {value.toString().padStart(2, '0')}
      </span>
      <span className="text-[10px] font-semibold uppercase text-white/45">
         {label}
      </span>
   </div>
);

export default CountdownTimer;
