import { day } from '../services/model.js'

// Dates are anchored once at first use or reset so that refreshes don't move a due date.
export function seed() {
  const now = Date.now()
  const ago = hours => now - hours * 3600000
  const orgs = [
    {id:'north',code:'ORG-0001',name:'VNR VJIET',city:'Hyderabad',type:'College',domain:'vnrvjiet.in',website:'https://vnrvjiet.ac.in',email:'office@vnrvjiet.in'},
    {id:'lake',code:'ORG-0002',name:'Lakeview Institute of Technology',city:'Pune',type:'College',domain:'lakeview.example',website:'https://lakeview.example',email:'office@lakeview.example'},
  ]
  const departments = [
    ['IT','Information Technology'],['CSE','Computer Science and Engineering'],['ECE','Electronics and Communication Engineering'],
    ['EEE','Electrical and Electronics Engineering'],['ME','Mechanical Engineering'],['CE','Civil Engineering'],['AIML','Artificial Intelligence and Machine Learning'],
  ].map(([code,name],i)=>({id:'d'+i,orgId:'north',code,name}))
  departments.push({id:'d7',orgId:'lake',code:'CSE',name:'Computer Science and Engineering'})
  const classes = departments.flatMap((d,i)=>[1,2,3,4].flatMap(year=>
    (i===0 || i===1 ? ['A','B'] : ['A']).map(section=>({
      id:d.id+year+section,orgId:d.orgId,deptId:d.id,year,section,
      code:[orgs.find(o=>o.id===d.orgId).code,d.code,new Date().getFullYear()-year+1,section].join('-'),
    }))))
  const clubs = [
    ['Coding Club','Practice algorithms, build web apps and team up for hackathons.'],
    ['AI and Machine Learning Club','Experiment with data, models and responsible AI.'],
    ['Robotics Club','Design and program autonomous machines in our makerspace.'],
    ['Entrepreneurship Cell','Find cofounders, test an idea and pitch to mentors.'],
    ['Photography Club','Join weekend photo walks and exhibit campus stories.'],
    ['Cultural Club','Perform music, theatre and dance at our annual festival.'],
  ].map(([name,description],i)=>({id:'club'+i,orgId:'north',code:'ORG-0001-C00'+(i+1),name,description,type:i<3?'Technical':'Non-technical'}))
  clubs.push({id:'club6',orgId:'lake',code:'ORG-0002-C001',name:'Lakeview Coding Society',type:'Technical',description:'Peer programming at Lakeview.'})
  const users = []
  function account(id,role,name,alias,code,extra={},orgId='north') {
    const domain = orgs.find(o=>o.id===orgId)?.domain || 'campusconnect.example'
    users.push({id,role,name,email:alias+'@'+domain,code,orgId,read:[],saved:[],calendar:[],registered:[],seen:[],classIds:[],...extra})
  }
  account('charan','student','Charan Teja Kumbaji','charan','24071A1212',{
    roll:'24071A1212',deptId:'d0',classId:'d03A',saved:['n1','ev1'],calendar:['ev0'],read:['n2','n4','n6'],
  })
  account('faculty','faculty','Dr. Ananya Rao','ananya','ORG-0001-F001',{deptId:'d0',classIds:['d03A','d03B','d02A']})
  account('coord','coordinator','Rohan Mehta','rohan','ORG-0001-CC001',{clubId:'club0'})
  account('dept','dept','Dr. Suresh Kumar','suresh','ORG-0001-D001',{deptId:'d0'})
  account('org','org','Prof. Kavitha Reddy','kavitha','ORG-0001-A001')
  account('platform','platform','Aditi Sharma','aditi','PLATFORM-01',{},null)
  account('cse','student','Sneha Iyer','sneha','24071A0504',{roll:'24071A0504',deptId:'d1',classId:'d13A'})
  account('other','student','Arjun Shah','arjun','LV23012',{roll:'LV23012',deptId:'d7',classId:'d73A'},'lake')
  account('lakeadmin','org','Dr. Mira Joshi','mira','ORG-0002-A001',{},'lake')
  account('faculty2','faculty','Prof. Vikram Das','vikram','ORG-0001-F002',{deptId:'d1',classIds:['d13A','d13B']})
  ;['Nikhil Jain','Priya Nair','Varun Reddy','Meghana Devi','Rishi Verma','Aarohi Patel','Diya Singh','Aditya Rao','Kiran Roy','Abhay Kumar'].forEach((name,i)=>{
    const deptId = 'd'+Math.max(0,i-3)
    const roll = '24071A'+(i<4?'12':'0'+i)+(16+i)
    account('s'+i,'student',name,name.split(' ')[0].toLowerCase(),roll,{deptId,roll,classId:i===2?'d03B':i===3?'d02A':deptId+'3A'})
  })
  clubs.slice(1).forEach((club,i)=>account('co'+(i+1),'coordinator',
    ['Nisha Singh','Karthik Naidu','Akhil Rao','Tara Lal','Sana Ali','Rahul Dev'][i],
    'club'+(i+2),club.code+'-Lead',{clubId:club.id},club.orgId))

  const announcements = []
  function notice(title,category,description,authorId,offset,time='',action='',priority='Medium',extra={}) {
    const i=announcements.length
    const createdAt=ago(i<3 ? i*2+0.5 : 20*(i-2))
    const target=authorId==='faculty'?{deptId:'d0',year:3,classIds:['d03A']} : authorId==='dept'?{deptId:'d0'}:{}
    announcements.push({id:'n'+i,title,category,description,authorId,orgId:'north',createdAt,updatedAt:createdAt,
      publishDate:day(0,createdAt),deadline:offset==null?'':day(offset),time,action,priority,link:'',attachment:null,
      deptId:'',year:'',classIds:[],progress:action?{s0:'Completed'}:{},...target,...extra})
  }
  notice('Mid-semester exam timetable released','Examination','The third-year IT mid-semester exams begin with Software Engineering in B Block, rooms 301–304. Bring your hall ticket and college ID. Arrive 15 minutes before the paper starts.','dept',5,'10:00','','High',{year:3})
  notice('Campus placement drive registrations','Placement','The placement cell invites eligible students to the Nova Systems hiring drive. Update your résumé and submit your details at the placement office in A Block.','org',3,'16:00','Register with the placement cell','High',{year:3})
  notice('DBMS lab record submission','Assignment','Finish experiments 6–9, attach your SQL output and bring the signed record to the database lab.','faculty',1,'15:30','Submit your DBMS lab record','High')
  notice('Design thinking workshop','Workshop','Bring a sketchbook for an interactive session on user interviews and paper prototypes at the Innovation Centre. Seats are first come, first served.','org',0,'14:00')
  notice('Merit scholarship applications open','Scholarship','Visit the student welfare office with your previous semester marksheet and a copy of your identity card. Applications close this week.','org',6,'17:00','Submit your scholarship application')
  notice('Software engineering project review','Academic','Each team has ten minutes to present its progress. Meet your guide in IT Seminar Hall 2 with a working prototype.','faculty',0,'10:30')
  notice('Summer internship orientation','Internship','Join the career guidance team in the main auditorium for a session on internship applications, interviews and portfolio reviews.','org',2,'11:00')
  notice('Computer networks problem set','Assignment','Complete the subnetting exercises from Unit 3 and submit a handwritten solution in class. Show your intermediate calculations.','faculty',4,'12:00','Complete Unit 3 exercises','Medium',{progress:{charan:'In progress',s1:'Completed'}})
  notice('CodeSprint team formation','Hackathon','Find teammates for our 24-hour campus hackathon. Meet the coding club volunteers in Lab 4 after classes.','coord',2,'16:30')
  notice('Library hours extended','General announcement','The central library will remain open until 9 PM on weekdays during exam preparation. Carry your student ID to use the reading rooms after 6 PM.','org')
  notice('Elective preference form','Academic','Choose three electives in order of preference and hand the form to your class representative. Contact the department office for changes.','dept',-1,'17:00','Submit elective preferences','High')
  notice('Music and dance auditions','Cultural event','Solo and group auditions for the cultural festival take place in the open-air theatre. Prepare a two-minute piece and bring your own backing track.','co5',7,'15:00')
  notice('Operating systems case study','Assignment','Compare two process scheduling algorithms with examples from the lab. Submit a two-page report.','faculty',-2,'16:00','Hand in the scheduling report','Medium',{progress:{charan:'Completed',s0:'Completed',s1:'Completed'}})
  notice('IoT lab induction','Technical event','Explore the new sensor kits with the robotics team. Students from every branch are welcome in the makerspace.','co2',8,'10:00')
  notice('Student profile verification','General announcement','Check that your roll number, section and institutional email are correct. Report corrections to the college office.','org',-3,'15:00','Verify your student details','Low',{progress:{charan:'Completed'}})
  notice('CSE seminar series','Academic','Present your research poster in the CSE seminar hall.','faculty2',4,'10:00','Prepare your poster','Medium',{deptId:'d1',classIds:['d13A']})
  notice('Lakeview orientation day','Academic','Meet the Lakeview faculty at the Pune campus courtyard. Bring your first design sketch.','lakeadmin',2,'09:30','Prepare a design sketch','Medium',{orgId:'lake',progress:{}})
  const tasks = [
    ['Revise algorithm notes',0,'20:00','High','In progress','Review dynamic programming before the quiz.'],
    ['Prepare presentation slides',2,'18:00','Medium','Pending','Add the workflow diagram and project objectives.'],
    ['Return library books',5,'16:00','Low','Pending','Return the database systems textbook.'],
    ['Update portfolio',-2,'20:00','Low','Overdue','Add a screenshot of my team project.'],
    ['Plan study group',-1,'13:00','Medium','Completed','Reserve a discussion room.'],
  ].map(([title,offset,time,priority,status,description],i)=>({id:'p'+i,title,deadline:day(offset),time,priority,status,description,orgId:'north',userId:'charan',createdAt:ago(10+i*19)}))
  const events = [
    ['CodeSprint Hackathon',0,3,'09:00','Innovation Centre','Build a useful campus tool in 24 hours. Mentors will help teams test ideas, deploy a prototype and prepare a short pitch.','2–4','₹25,000 prize pool'],
    ['Frames of Campus',4,1,'15:30','Central Library steps','Bring a phone or camera for a guided golden-hour walk. Capture the small details that make campus life memorable.','Individual','Featured in the club exhibition'],
    ['Neural Networks Lab',1,4,'11:00','IT Lab 2','Train a small image classifier from scratch in a hands-on beginner workshop. Bring a laptop.','Individual'],
    ['Rhythm Night',5,6,'17:30','Open-air theatre','An evening of live student bands, dance showcases and acoustic sets. Gates open thirty minutes before the show.','Individual'],
    ['Robo Rally',2,8,'10:00','Makerspace','Program a line-following robot and race through an obstacle course. A practice track and sensor kits will be available.','2–3','₹8,000 for the winning team'],
    ['Pitch Perfect',3,10,'13:00','Seminar Hall A','Pitch a student venture in three minutes and get practical feedback from founders and alumni.','1–3','Incubator mentorship'],
    ['Open Source Saturday',0,12,'10:30','CSE Lab 1','Make a first open-source contribution with a club mentor. Bring your laptop and a project idea.','Individual'],
    ['Short Film Showcase',4,15,'16:00','Main auditorium','Screen a short campus film and join a discussion about composition, sound and storytelling.','1–5','Audience choice award'],
    ['Lakeview Dev Day',6,5,'11:00','Lakeview auditorium','Build a simple web application alongside fellow Lakeview students.','Individual'],
  ].map(([title,club,offset,time,venue,description,teamSize,prizes=''],i)=>({
    id:'ev'+i,orgId:clubs[club].orgId,authorId:club?'co'+club:'coord',createdAt:ago(24+i*2),
    title,description,clubId:'club'+club,banner:'',eligibility:'All students of '+(club===6?'Lakeview':'VNR VJIET'),date:day(offset),time,venue,
    registrationDeadline:day(offset-1),link:'',fee:i===4?'₹100 per team':'Free',teamSize,
    contact:users.find(u=>u.clubId===clubs[club].id).email,rules:'Bring your college ID. Check in at the venue 15 minutes before the start. All work must be original.',prizes,
  }))
  const contests = [
    ['Starters Practice Round','CodeChef',1,'20:00','2 hours','www.codechef.com/contests'],
    ['Weekly Challenge','LeetCode',3,'08:00','90 minutes','leetcode.com/contest/'],
    ['Div. 3 Training Round','Codeforces',5,'19:30','2 hours 15 minutes','codeforces.com/contests'],
    ['Biweekly Challenge','LeetCode',8,'20:00','90 minutes','leetcode.com/contest/'],
    ['LunchTime Practice','CodeChef',11,'13:00','2 hours','www.codechef.com/contests'],
  ].map(([title,platform,offset,time,duration,host],i)=>({id:'ct'+i,orgId:'north',title,platform,date:day(offset),time,duration,description:'A fictional practice slot for arrays, graphs and problem solving. Check the platform for its actual contest schedule.',link:'https://'+host}))
  const requests=[
    {id:'req0',kind:'student',status:'pending',orgId:'north',deptId:'d0',classId:'d03A',name:'Anika Rao',roll:'24071A1244',email:'anika@vnrvjiet.in',createdAt:ago(4)},
    {id:'req1',kind:'org',status:'pending',name:'Deccan Hills College',type:'College',domain:'deccanhills.example',website:'https://deccanhills.example',email:'office@deccanhills.example',representative:'Prof. Raj Bhat',phone:'9000000000',address:'University Road, Hyderabad',document:'Authorization.pdf',createdAt:ago(12)},
  ]
  return {orgs,departments,users,classes,clubs,requests,announcements,tasks,events,contests}
}
