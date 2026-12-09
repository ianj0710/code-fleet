import {r13Questions} from './r13-questions.js';
import {courses, topicKey} from './public/topics.js';
import {businessQuestions} from './business-questions.js';

// First option is the answer. Options are shuffled when the question is drawn.
const raw = {
'1.1':[
['Which register holds the address of the next instruction to fetch?','Program counter','Accumulator','Memory data register','Control unit','The program counter keeps track of the address of the next instruction.'],
['What does the memory address register hold?','The address of the location being accessed','The contents fetched from that address','The most recent calculation result','The CPU clock speed','The MAR holds an address. The MDR holds the data being transferred.'],
['Which CPU component carries out comparisons and arithmetic?','ALU','Control unit','Program counter','RAM','The arithmetic logic unit performs calculations and logical comparisons.'],
['How can a larger cache improve performance?','More frequently used instructions and data can be held close to the CPU','It increases secondary storage capacity','It makes single-core programs use four cores','It removes the need to decode instructions','Access to cache is generally faster than access to RAM.'],
['Which device typically contains an embedded system?','A microwave oven controller','A standalone HDMI cable','A passive heatsink','An unformatted USB cable','The microwave controller is a computer built into a device to perform a dedicated task.'],
['Which sequence gives the CPU instruction cycle?','Fetch, decode, execute','Decode, execute, fetch','Execute, fetch, store','Fetch, execute, decode','The CPU fetches an instruction, interprets it and carries it out.']],
'1.2':[
['Which type of primary memory is normally volatile?','RAM','ROM','Flash memory','Optical storage','RAM loses its contents when power is removed.'],
['Why might a laptop use an SSD instead of a hard disk?','It has no moving parts and is less vulnerable to knocks','It stores data only when powered','It reads using a laser','It always costs less per gigabyte','Solid-state drives have no moving read heads or spinning platters.'],
['What is virtual memory?','Secondary storage used to extend available memory','A backup copy of the ROM','An extra processor core','A larger CPU cache','The operating system can move data between RAM and secondary storage when RAM is under pressure.'],
['What must lossless compression allow?','Exact reconstruction of the original data','Removal of quiet audio samples','Reduction in colour depth','A guaranteed reduction for every file','Lossless decoding reproduces the original data exactly.'],
['Ignoring metadata, what is the size of a 20 × 10 pixel image with a colour depth of 4 bits?','800 bits','200 bits','80 bits','800 bytes','Multiply width by height by colour depth.'],
['What does a higher audio sample rate mean?','More sound measurements per second','More bits in each measurement','A shorter audio clip','Fewer channels recorded','Sample rate is the number of samples taken per second.'],
['What is the main purpose of a character set?','To map characters to numeric codes','To compress an image','To define CPU registers','To order files by size','A character set assigns a code to each character it represents.']],
'1.3':[
['What is the effect of a central switch failing in a simple star network?','Devices connected through it lose that network connection','Only the device nearest the switch disconnects','The network automatically becomes a mesh','It increases bandwidth for everyone','The central switch is a single point of failure in this star.'],
['Which device forwards data between different networks?','Router','Keyboard','Repeater cable','Network interface card','A router forwards packets between networks.'],
['Which protocol is commonly used to send email between mail servers?','SMTP','IMAP','HTTPS','FTP','SMTP is used for sending email. IMAP is used to access mail held on a server.'],
['What does DNS do when you visit a website?','Looks up an IP address for the domain name','Assigns a new MAC address','Increases wireless signal strength','Compresses the website images','DNS resolves domain names to records such as IP addresses.'],
['What does network bandwidth describe?','The maximum rate at which data can be transferred','The time taken for a packet to reach its destination','The physical length of every cable','The number of addresses in a web page','Bandwidth is a capacity measured as a rate. Latency is delay.'],
['What is a benefit of dividing network communication into layers?','One layer can change while keeping its interfaces to other layers consistent','Every device must use identical hardware','Encryption becomes unnecessary','Packets always arrive in the order sent','Layers have separate responsibilities and communicate through defined interfaces.']],
'1.4':[
['A fake school email asks pupils to enter their password on a lookalike website. What is this?','Phishing','Fragmentation','Lossless compression','Load balancing','Phishing impersonates a trusted source to trick someone into sharing information or taking an action.'],
['Which measure restricts network traffic according to rules?','Firewall','Disk defragmenter','Compiler','Display driver','A firewall controls traffic according to configured rules.'],
['Why should a pupil account have fewer permissions than an administrator account?','To limit what an ordinary account can access or change','To increase the monitor refresh rate','To remove the need to back up data','To prevent every phishing attempt','Access levels limit permissions to what the role needs.'],
['What is malware?','Software designed to harm systems, misuse data or gain unauthorised access','Any software with a licence fee','A device that forwards packets','A tool for formatting disks','Malware is malicious software such as a virus or ransomware.'],
['Which measure helps keep intercepted data confidential?','Encryption','File sorting','Automatic screen dimming','Using a shorter filename','Encryption transforms readable data into a form that requires the appropriate key to read.'],
['Which measure helps protect an account when a password has been stolen?','Multi-factor authentication','A larger hard disk','A faster switch','Clearing the browser history','An additional factor can prevent a stolen password alone from granting access.']],
'1.5':[
['Which operating system function lets several programs share the CPU?','Processor scheduling','File compression','Source code translation','Packet encryption','The operating system allocates CPU time to running tasks.'],
['What is the purpose of a device driver?','To let the operating system communicate with hardware','To sort files by filename','To convert images to text','To store application passwords','A driver provides the software interface to a hardware device.'],
['Which utility can make a file occupy less storage space?','Compression utility','File explorer','Text editor','Process scheduler','Compression uses a more compact representation of data.'],
['What does disk defragmentation do on a magnetic hard drive?','Rearranges parts of files so they are stored together where possible','Deletes all backups','Increases the physical disk capacity','Encrypts the whole drive','Keeping file fragments together can reduce mechanical head movement.'],
['Which operating system feature lets users organise files into folders?','File management','Peripheral control','Processor scheduling','Memory management','File management covers naming, organising and accessing files and folders.']],
'1.6':[
['Which UK law specifically covers unauthorised access to computer material?','Computer Misuse Act 1990','Copyright, Designs and Patents Act 1988','Data Protection Act 2018','Equality Act 2010','The Computer Misuse Act covers offences including unauthorised access to computer material.'],
['Which action best reflects data minimisation?','Collect only the personal data needed for the stated purpose','Keep every record indefinitely','Make all personal records public','Ask for optional details without a purpose','Data minimisation means keeping personal data adequate, relevant and limited to what is necessary.'],
['Which action is most likely to reduce electronic waste?','Repair working devices and replace only failed components','Replace all devices annually','Dispose of batteries in general waste','Buy a second device for every pupil regardless of need','Repair and reuse can extend a device’s life and reduce discarded equipment.'],
['What is a defining feature of open-source software?','Its licence gives users access to the source code and rights to modify it','It can never be sold','It has no copyright','Its source code is hidden from everyone','Open-source licensing makes source code available and permits modification under licence terms.'],
['A homework app assumes every pupil has reliable broadband. Which issue is most directly raised?','The digital divide','Lossy compression','Clock skew','Processor bottlenecks','Unequal access to devices or connectivity can prevent some pupils from participating.']],
'2.1':[
['What must be true before applying binary search?','The items must be sorted','The list must have an even length','All values must be unique','The items must be stored in a stack','Binary search rules out one half based on the ordering of the items.'],
['What does a linear search do?','Checks items one at a time until it finds the target or runs out of items','Always starts at the middle','Sorts items before comparing them','Checks only the first and last item','Linear search can check each item in order and can work on unsorted data.'],
['Which description fits merge sort?','Split into smaller lists, then merge sorted lists together','Repeatedly swap adjacent items when out of order','Find the target by halving a sorted list','Insert each item immediately into a random position','Merge sort divides the list, then combines sorted parts in order.'],
['Which computational thinking technique removes irrelevant detail?','Abstraction','Decomposition','Iteration','Validation','Abstraction focuses on the details needed to solve the problem.'],
['In an ascending bubble sort, what happens when an adjacent pair is 9 followed by 3?','They swap places','Both are removed','Only 9 is moved to the start','The whole list is split in half','Bubble sort exchanges adjacent items that are in the wrong order.'],
['Which flowchart shape typically represents a decision?','Diamond','Rectangle','Parallelogram','Oval','The diamond represents a test with alternative paths.']],
'2.2':[
['What is the result of 17 MOD 5?','2','3','5','12','MOD gives the remainder after integer division.'],
['Which data type is most suitable for a telephone number such as 02912345678?','String','Integer','Boolean','Real','A string preserves the leading zero and allows formatting.'],
['Which structure is most appropriate when a block should execute exactly six times?','Count-controlled iteration','Selection','Sequence alone','A condition-controlled loop with no counter','The number of repetitions is known, so a count-controlled loop fits.'],
['What is the purpose of a parameter?','To let a subprogram receive a value when called','To permanently disable a subprogram','To replace all local variables','To force a program to output to a file','A parameter names an input a subprogram can receive from a caller.'],
['In Python, what is printed by print([4, 7, 9][1])?','7','4','9','1','Python list indexes start at 0, so index 1 is the second item.'],
['Which SQL keyword specifies the table to read in a SELECT query?','FROM','WHERE','AND','ORDER BY','FROM names the source table. WHERE filters the rows.']],
'2.3':[
['A program accepts ages from 11 through 16 inclusive. Which pair tests the two valid boundaries?','11 and 16','10 and 17','12 and 15','0 and 100','The lowest and highest accepted values are valid boundary data.'],
['Which check ensures a required name field has been filled in?','Presence check','Range check','Length check for exactly six characters','Type check for an integer','A presence check rejects an empty required value.'],
['A program runs but calculates area as length + width. What type of error is this?','Logic error','Syntax error','Translation error caused by a missing bracket','Hardware error','The program runs, but the incorrect algorithm gives the wrong result.'],
['Which practice most directly helps a programmer maintain code later?','Use meaningful names and comments where needed','Give every variable a single-letter name','Write the whole program on one line','Remove every subprogram','Meaningful identifiers and relevant comments make intent easier to understand.'],
['When is iterative testing performed?','Throughout development as the program is built and revised','Only once after the program is complete','Only before any code exists','Only after users have stopped using the program','Iterative testing checks changes as development progresses.']],
'2.4':[
['When does an AND gate output 1?','When both inputs are 1','When at least one input is 1','When both inputs are 0','When the two inputs differ','AND requires both inputs to be true.'],
['What is the output of NOT 1?','0','1','2','It depends on a second input','NOT inverts its single input.'],
['How many rows are required for a complete truth table with three binary inputs?','8','3','6','9','Each input has two possibilities, giving 2 × 2 × 2 combinations.'],
['Which expression is true when either A or B is true, including when both are true?','A OR B','A AND B','NOT A','NOT B','OR is inclusive and is true when at least one input is true.'],
['If A = 1, B = 0 and C = 0, what is (A AND B) OR C?','0','1','2','Undefined','A AND B evaluates to 0, then 0 OR 0 also evaluates to 0.']],
'2.5':[
['What does a compiler do?','Translates a program before the translated code is run','Executes the source one statement at a time without compiling the complete program first','Adds comments to every variable','Checks only the first line of code','A compiler translates the program before execution of its translated form.'],
['Which is an advantage of a high-level language?','It is generally easier for people to read and write','It always executes faster than machine code','The CPU directly executes its source text','Every statement corresponds to exactly one processor instruction','High-level languages use abstractions that make programs easier to express.'],
['Which IDE feature helps locate a missing bracket?','Error diagnostics','A colour picker','File compression','An image viewer','Error diagnostics help identify and locate problems in source code.'],
['What does an IDE’s run-time environment allow you to do?','Execute the program and observe its behaviour','Recover from physical damage to storage','Create user accounts for a network','Change the instruction set of the CPU','A run-time environment supplies what the program needs to run while it is being developed.'],
['What distinguishes machine code?','Its instructions can be executed directly by the relevant processor','It is written primarily for humans to read','It runs unchanged on all processor instruction sets','It contains only comments','Machine instructions are encoded for a particular instruction set.']]
};
for (const n of [13,19,26,37,42,53,58,69,75,86,93,105]) {
 const binary = x => x.toString(2).padStart(8,'0');
 raw['1.2'].push([`Which 8-bit binary value represents denary ${n}?`,binary(n),binary(n+1),binary(n-2),binary(n+4),`${binary(n)} represents ${n} when you add the place values of the 1 bits.`]);
}
const readQuestions = source => Object.entries(source).flatMap(([topic, rows]) => rows.map(([prompt,answer,...rest]) => ({topic,prompt,answer,explanation:rest.pop(),options:[answer,...rest]})));
const bank = readQuestions(raw);
Object.values(raw).forEach(rows=>rows.length=0);
// Original practice questions and generated calculation/trace variants.
function extra(topic, prompt, answer, wrong, explanation) {
 raw[topic].push([prompt,String(answer),...wrong.map(String),explanation]);
}
const flashcards = {
 '1.1':[
  ['Which CPU component coordinates the fetch–decode–execute cycle?','Control unit','ALU','SSD','Memory data register','The control unit decodes instructions and coordinates their execution.'],
  ['Where is the result of an ALU calculation commonly held in a simple CPU model?','Accumulator','Program counter','Memory address register','ROM','The accumulator stores intermediate results from arithmetic or logic operations.'],
  ['Which register holds data being transferred to or from main memory?','Memory data register','Memory address register','Program counter','Clock','The MDR stores the data. The MAR stores the address.'],
  ['In a Von Neumann system, where are instructions and data held while in use?','In the same main memory','Only in separate CPU caches','Instructions in the ALU and data in ROM','Only in secondary storage','Von Neumann architecture uses a shared memory for instructions and data.'],
  ['Why might adding cores offer little benefit to a particular task?','The task cannot be split into work that runs in parallel','A core cannot execute instructions','Adding cores always reduces cache size to zero','Extra cores replace main memory','Extra cores help when the work can be split across them.']],
 '1.2':[
  ['What does ROM commonly contain in a computer?','Instructions used to start up the device','Every open application','The contents of the clipboard','Temporary variables from a running game','ROM is non-volatile and is commonly used for firmware.'],
  ['What is the smallest unit of binary data?','Bit','Byte','Nibble','Kilobyte','A bit holds one of two values.'],
  ['Why is lossy compression unsuitable for a plain-text program file?','Discarded data could change the code','The file would necessarily become larger','It requires a magnetic disk','It cannot produce any output','Lost characters can change how the program works.']],
 '1.3':[
  ['Which device sends network frames to the appropriate port using MAC addresses?','Switch','Wireless antenna','Modem cable','Web server','A switch learns which MAC addresses are associated with its ports.'],
  ['Which protocol is the secure counterpart to HTTP?','HTTPS','FTP','SMTP','POP','HTTPS protects HTTP traffic using encryption.'],
  ['Where is a local area network normally used?','Within a limited area such as one school site','Across every network on the internet','Only between continents','Only to connect a keyboard to its host','A LAN covers a limited geographical area.'],
  ['What is the role of a client in a client-server network?','Request a service from a server','Host every network service','Provide electricity to a router','Replace the DNS system','A client requests a resource or service, such as a file or web page.'],
  ['Why might a mesh network keep working after a link fails?','Traffic can take alternative paths','All nodes shut down automatically','Every node is connected only to one switch','The network removes all addresses','Multiple connections can provide alternate routes.'],
  ['What does a wireless access point let devices do?','Connect to a network over Wi-Fi','Store permanent backups','Translate source code','Produce their own IP protocol','A wireless access point connects Wi-Fi devices to a network.'],
  ['What is an advantage of agreed network standards?','Equipment from different manufacturers can communicate','Every connection has identical speed','A network never needs security','All traffic travels by cable','Standards help independently made products interoperate.'],
  ['What is meant by latency?','The delay in sending or receiving data','The total size of a file','The number of network cables','The maximum data transfer rate','Latency measures a delay, while bandwidth measures transfer capacity.']],
 '1.4':[
  ['What is the aim of a denial-of-service attack?','Make a service unavailable to legitimate users','Improve network speed','Provide a backup copy','Verify a user’s identity','Such attacks disrupt access to a service.'],
  ['What usually distinguishes ransomware from other malware?','It demands payment after blocking access to files or systems','It checks data against a permitted range','It distributes legitimate operating system updates','It verifies messages came from a known sender','Ransomware typically prevents access and demands a ransom.'],
  ['What is the purpose of anti-malware software?','Detect and deal with malicious software','Compress old files','Share bandwidth among users','Assign an IP address','Anti-malware software can detect, quarantine or remove threats.'],
  ['Why should a school install security patches?','To fix known weaknesses in software','To increase screen resolution','To give all users administrator rights','To remove its need for passwords','Patches can correct vulnerabilities found in a system.'],
  ['Which is the best example of authentication?','Proving your identity before access is granted','Making a copy of a file','Deleting a temporary file','Connecting a USB charger','Authentication verifies that a user is who they claim to be.'],
  ['Why separate pupil and staff areas on a network?','To limit pupil access to files and services intended for staff','To turn all local networks into the internet','To make every device a server','To give pupil accounts more privileges','Separation and access controls restrict access to authorised users.'],
  ['Which is social engineering?','Persuading someone to reveal private information','Reordering files on a hard disk','Converting a number to binary','Encrypting a legitimate backup','Social engineering manipulates people into disclosing information or doing something unsafe.'],
  ['What helps recovery when original files have been corrupted?','A verified backup created before corruption','A new desktop background','A stronger screen lock by itself','Renaming the damaged files','A verified backup provides a copy that can be restored.']],
 '1.5':[
  ['What does memory management in an operating system do?','Allocate and track memory used by processes','Encrypt every file automatically','Test each program for logic errors','Convert all data to images','The operating system assigns memory to running programs and reclaims it.'],
  ['What is the function of a graphical user interface?','Let users interact using visual controls such as menus','Schedule CPU time for background jobs','Move packets between networks','Manage the disk read head mechanically','A GUI provides visible controls for interaction.'],
  ['What is a function of user management in an operating system?','Create accounts and manage their permissions','Perform arithmetic for the CPU','Compress sound files','Translate high-level code','User management controls accounts and their access.'],
  ['Which task is a backup utility designed for?','Create copies that can be restored later','Render a game at a higher frame rate','Control input from a mouse','Translate a domain name','Backups enable recovery after file loss or damage.'],
  ['What is the main purpose of an operating system?','Manage hardware and provide services for applications','Act as a word processor','Manufacture additional RAM','Replace the network switch','The OS manages system resources and supports applications.'],
  ['What does encryption utility software do?','Transforms readable data so a key is needed to read it','Arranges blocks on a hard disk','Copies data into the CPU cache','Creates a new user interface','Encryption helps protect the confidentiality of data.']],
 '1.6':[
  ['Which issue arises when employees are expected to answer work messages late at night?','Work–life balance','Increased colour depth','Lower network latency','Reduced secondary storage capacity','Constant connectivity can affect work–life balance.'],
  ['Which design choice helps users who cannot hear audio instructions?','Include captions with the instructions','Use only higher quality speakers','Remove the visual controls','Increase the sample rate','Captions provide a visual way to access spoken information.'],
  ['Which is an environmental cost of running a data centre?','Electricity used by servers and cooling','Fewer clicks in a website menu','Wider choice of screen fonts','A reduction in password length','Servers and cooling equipment consume energy.'],
  ['Which law primarily protects original software against unauthorised copying in the UK?','Copyright, Designs and Patents Act 1988','Computer Misuse Act 1990','Data Protection Act 2018','Road Traffic Act 1988','Copyright can protect original source code and restrict unauthorised reproduction.'],
  ['What does a proprietary licence typically restrict?','Users’ rights to modify or redistribute the software','How fast the CPU runs','Which IP addresses a router sees','How an operating system allocates RAM','The licence defines what users can do with the software.'],
  ['Which is an ethical concern with face recognition in public places?','People may be tracked without their knowledge','Files can use different extensions','Screens may use different resolutions','Processors may contain more than one core','Public identification and monitoring raise questions about privacy and consent.']],
 '2.1':[
  ['Which technique breaks a large problem into manageable parts?','Decomposition','Abstraction','Compression','Encryption','Decomposition divides a problem into smaller sub-problems.'],
  ['Which sorting process inserts the next value into its correct position in a growing sorted section?','Insertion sort','Bubble sort','Merge sort','Linear search','Insertion sort builds a sorted section one item at a time.'],
  ['Which flowchart shape is commonly used to show input or output?','Parallelogram','Diamond','Oval','Rectangle','A parallelogram typically represents input or output.']],
 '2.2':[
  ['What is a named value that should not change during execution?','Constant','Accumulator','Parameter list','Loop index','A constant represents a value that remains fixed.'],
  ['Which structure selects one path based on a condition?','Selection','Sequence','Iteration','Concatenation','Selection uses a condition, such as an IF statement, to choose a path.'],
  ['What is concatenation?','Joining strings end to end','Converting decimal to binary','Dividing one integer by another','Changing an item in an array to a Boolean','Concatenation combines strings into a longer string.'],
  ['Which data type is appropriate for storing whether an order has been paid?','Boolean','Integer','Real','Character','A Boolean can represent true or false.']],
 '2.3':[
  ['Which term describes a missing colon at the end of a Python if statement?','Syntax error','Logic error','Hardware fault','Normal test result','A syntax error breaks the language’s grammar rules.'],
  ['When is final testing carried out?','After development, on the completed program','Before any code is written','After each individual edit only','Only when code has been deleted','Final testing checks the finished product against its requirements.'],
  ['What makes a program defensive?','It anticipates invalid input and handles it safely','It hides all error messages regardless of context','It elevates every user to administrator','It assumes every value entered is valid','Defensive design anticipates and handles problems.'],
  ['What is the purpose of authentication in a checkout program?','Verify a user’s identity before granting account access','Confirm a price is greater than zero','Convert a postcode to upper case','Work out the total cost of an order','Authentication checks identity, while validation checks whether input is acceptable.']],
 '2.4':[
  ['What is the output of 0 OR 0?','0','1','2','Undefined','OR gives 1 only when one or both inputs are 1.'],
  ['What is the output of 1 AND 0?','0','1','2','Undefined','AND gives 1 only when both inputs are 1.']],
 '2.5':[
  ['What does an interpreter typically do when it encounters an error?','Stops execution when it reaches the offending statement','Creates a standalone executable anyway','Rewrites the whole program automatically','Translates the whole program before executing any of it','An interpreter processes instructions as the program runs and can report errors when it reaches them.'],
  ['Which statement describes a low-level language?','Its instructions are closely tied to the hardware','It always runs unchanged on any processor','Its statements are always written as complete English sentences','It is used only for web page styling','Low-level languages closely reflect the instruction set of a processor.'],
  ['Which tool in an IDE is used primarily to write or revise source code?','Editor','Error diagnostics','Run-time environment','Disk defragmenter','The editor is the part of the IDE used to author source code.'],
  ['Why is syntax highlighting useful?','It helps distinguish elements such as keywords, strings and comments','It makes every program logically correct','It generates backups of every disk sector','It makes processor instructions execute faster','Highlighting makes structure and language elements easier to recognise.'],
  ['A team wants to ship an executable that can run without its source code. Which tool fits?','Compiler','Source code editor','File compression tool','Interpreter running directly from the source','A compiler can produce a translated executable for distribution.']]
};
for(const [topic,rows] of Object.entries(flashcards))raw[topic].push(...rows);

for(let i=0;i<18;i++) {
 const a=11+i*3, b=3+i%4, factor=2+i%3;
 const n=32+i*11, hex=n.toString(16).toUpperCase();
 const pixels=(10+i*5)*12, depth=2+i%4;
 extra('1.1',`A CPU runs at ${i+2} GHz. How many clock cycles is that per second?`,`${i+2} billion`,[`${i+2} million`,`${i+2} thousand`,`${(i+2)*10} billion`],'One gigahertz is one billion cycles per second.');
 extra('1.1',`CPU A and CPU B use the same design. A runs at ${(i+11)/10} GHz and B at ${(i+11)*factor/10} GHz. How many times as many clock cycles per second does B complete?`,factor,[factor+1,factor*10,1],'Divide B’s clock speed by A’s. Clock cycles are the quantity being compared.');
 extra('1.2',`What denary value is hexadecimal ${hex}?`,n,[n+1,n-1,n+16],`Use hexadecimal place values. ${hex} represents ${n}.`);
 extra('1.2',`Ignoring metadata, how many bits store a ${10+i*5} × 12 image with ${depth}-bit colour?`,pixels*depth,[pixels,pixels*depth*8,pixels*(depth+1)],'Multiply the number of pixels by the bits per pixel.');
 extra('1.3',`On an ideal link of ${b} megabits per second, how many seconds does it take to send ${b*a} megabits?`,a,[a*b,a+1,a*8],'Divide the amount of data in megabits by the rate in megabits per second.');
 const values=Array.from({length:7},(_,j)=>a+j*b);
 extra('2.1',`A binary search starts on this sorted list: [${values.join(', ')}]. Which value does it compare first?`,values[3],[values[0],values[2],values[4]],'Binary search first checks the middle item.');
 extra('2.1',`A linear search examines [${values.join(', ')}] from left to right. How many comparisons find ${values[2+i%4]}?`,3+i%4,[2+i%4,4+i%4,1],'Count the comparisons from the first item up to and including the target.');
 extra('2.2',`In Python, what does this print?\nx = ${a}\nfor i in range(${b}):\n    x = x + ${factor}\nprint(x)`,a+b*factor,[a+(b-1)*factor,b*factor,a+b*factor+factor],'The loop runs the specified number of times and adds the same amount on each pass.');
 // Use the computed values as the acceptance rule, with nearby distractors.
 const high=a+8+i;
 extra('2.3',`An integer input accepts ${a} to ${high}, inclusive. Which value tests exactly one below the lower boundary?`,a-1,[a,a+1,high+1],`${a-1} is the first integer below the minimum accepted value of ${a}.`);
 extra('2.3',`A game accepts levels ${a} through ${high}, inclusive. Which pair checks the highest valid level and the first invalid level above it?`,`${high} and ${high+1}`,[`${a-1} and ${a}`,`${high-2} and ${high-1}`,`${high+1} and ${high+2}`],'Test the valid upper boundary and the next integer above it.');
}
const booleanTemplates=[
 ['A AND (B OR C)',(a,b,c)=>a&&(b||c)],
 ['(A OR B) AND C',(a,b,c)=>(a||b)&&c],
 ['NOT (A AND B) OR C',(a,b,c)=>!(a&&b)||c],
 ['A AND (NOT B OR C)',(a,b,c)=>a&&(!b||c)],
 ['(A OR NOT B) AND C',(a,b,c)=>(a||!b)&&c],
 ['NOT (A OR B) AND C',(a,b,c)=>!(a||b)&&c],
 ['(A AND B) OR NOT C',(a,b,c)=>(a&&b)||!c]
];
for(const [expression,evaluate] of booleanTemplates) {
 for(const [a,b,c] of [[0,0,1],[0,1,0],[1,0,1],[1,1,0]]) {
  const output=Number(Boolean(evaluate(a,b,c)));
  extra('2.4',`With A = ${a}, B = ${b}, C = ${c}, what is ${expression}?`,output,[1-output,'2','Undefined'],`Evaluate the brackets and NOT operations first, then the remaining AND or OR. The result is ${output}.`);
 }
}

bank.push(...readQuestions(raw));
for (const [eduqas, edexcel, prompt, answer, ...rest] of businessQuestions) {
  const explanation = rest.pop();
  const options = [answer, ...rest];
  for (const [course, topic] of [['eduqas', eduqas], ['edexcel', edexcel]]) {
    if (topic === '-') continue;
    if (!Object.hasOwn(courses[course].topics, topic)) throw new Error('Invalid Business topic');
    bank.push({topic: topicKey(course, topic), prompt, answer, options, explanation});
  }
}

for (const [id, rows] of Object.entries(r13Questions)) {
  if (!Object.hasOwn(courses.r13.topics, id)) throw new Error('Invalid R13 topic');
  bank.push(...readQuestions({[topicKey('r13', id)]: rows}));
}

export {bank};
