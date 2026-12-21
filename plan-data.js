// The 19-week plan: [date, workout name, miles, kind]. Shared by the page (window.PLAN_DATA) and the server (require).
const PLAN=[
['2026-12-15','Run (Runna week 1)',2.0,'easy'],['2026-12-17','2.5mi Easy Run',2.5,'easy'],['2026-12-18','3.7mi Easy Run',3.7,'easy'],['2026-12-20','400m Repeats',2.5,'int'],
['2026-12-21','2.25mi Easy Run',2.25,'easy'],['2026-12-23','2mi Easy Run',2,'easy'],['2026-12-24','4.5mi Easy Run',4.5,'easy'],['2026-12-27','Progression Run',2,'tempo'],
['2026-12-28','3mi Easy Run',3,'easy'],['2026-12-29','Over and Unders 400m',2.5,'tempo'],['2026-12-31','5mi Easy Run',5,'easy'],['2027-01-03','Drop Set Hill Reps',2.2,'hill'],
['2027-01-04','2.5mi Easy Run',2.5,'easy'],['2027-01-06','2mi Easy Run',2,'easy'],['2027-01-07','3.25mi Long Run',3.25,'long'],['2027-01-10','Repeating Progressive Run',2,'tempo'],
['2027-01-11','2.75mi Easy Run',2.75,'easy'],['2027-01-12','800m Repeats',2.5,'int'],['2027-01-14','6mi Long Run',6,'long'],['2027-01-17','Over and Unders 1km',2.7,'tempo'],
['2027-01-18','3mi Easy Run',3,'easy'],['2027-01-20','2.75mi Easy Run',2.75,'easy'],['2027-01-21','6.5mi Block Long Run',6.5,'long'],['2027-01-24','Over and Unders 400m',2.8,'tempo'],
['2027-01-25','3.25mi Easy Run',3.25,'easy'],['2027-01-26','800m-400m-200m Intervals',3.2,'int'],['2027-01-28','7mi Long Run',7,'long'],['2027-01-31','Tempo 2 Miles',3.2,'tempo'],
['2027-02-01','3.75mi Easy Run',3.75,'easy'],['2027-02-03','3.5mi Easy Run',3.5,'easy'],['2027-02-04','7.5mi Hilly Progressive Long Run',7.5,'long'],['2027-02-07','Tempo 2 Miles',3.5,'tempo'],
['2027-02-08','3.25mi Easy Run',3.25,'easy'],['2027-02-09','Tempo 2 Miles',3.2,'tempo'],['2027-02-11','4.5mi Long Run',4.5,'long'],['2027-02-14','Drop Set Hill Reps',3.2,'hill'],
['2027-02-15','3.75mi Easy Run',3.75,'easy'],['2027-02-17','3.5mi Easy Run',3.5,'easy'],['2027-02-18','8.5mi Block Long Run',8.5,'long'],['2027-02-21','Steady into Tempo',3.8,'tempo'],
['2027-02-22','3.25mi Easy Run',3.25,'easy'],['2027-02-23','1km Repeats',4,'int'],['2027-02-25','9mi Long Run',9,'long'],['2027-02-28','Over and Unders 400m',4,'tempo'],
['2027-03-01','3.5mi Easy Run',3.5,'easy'],['2027-03-03','3.5mi Easy Run',3.5,'easy'],['2027-03-04','9.5mi Race Practice Long Run',9.5,'long'],['2027-03-07','Rolling 400s',4,'tempo'],
['2027-03-08','3.5mi Easy Run',3.5,'easy'],['2027-03-09','Over and Unders 1km',3.5,'tempo'],['2027-03-11','11mi Long Run',11,'long'],['2027-03-14','Pyramid Intervals',4.5,'int'],
['2027-03-15','3.25mi Easy Run',3.25,'easy'],['2027-03-17','3.25mi Easy Run',3.25,'easy'],['2027-03-18','5mi Long Run',5,'long'],['2027-03-21','Rolling 800s',3.2,'tempo'],
['2027-03-22','4.5mi Easy Run',4.5,'easy'],['2027-03-23','Over and Unders Miles',3.5,'tempo'],['2027-03-25','12mi Hilly Long Run',12,'long'],['2027-03-28','Hill Repeats',4.5,'hill'],
['2027-03-29','5mi Easy Run',5,'easy'],['2027-03-31','4.5mi Easy Run',4.5,'easy'],['2027-04-01','11mi Hilly Progressive Long Run',11,'long'],['2027-04-04','Over and Unders 1km',4.5,'tempo'],
['2027-04-05','4.5mi Easy Run',4.5,'easy'],['2027-04-06','Tempo 2.5mi',4,'tempo'],['2027-04-08','9.5mi Long Run',9.5,'long'],['2027-04-11','800m Repeats',3.5,'int'],
['2027-04-12','4.5mi Easy Run',4.5,'easy'],['2027-04-14','4.5mi Easy Run',4.5,'easy'],['2027-04-15','7.5mi Race Practice Long Run',7.5,'long'],['2027-04-18','Tempo 2 Miles',3.2,'tempo'],
['2027-04-20','Taper Fartlek',3.2,'int'],['2027-04-22','3.25mi Easy Run',3.25,'easy'],['2027-04-25','Half Marathon Race',13.1,'race']
];
const PLAN_META={start:'2026-12-14',weeks:19,race:'2027-04-25'};
if(typeof module!=='undefined'&&module.exports)module.exports={PLAN,PLAN_META};
if(typeof window!=='undefined'){window.PLAN_DATA=PLAN;window.PLAN_META=PLAN_META}
