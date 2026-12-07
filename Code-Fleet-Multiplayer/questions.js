const topics = {
 '1.1':'Systems architecture','1.2':'Memory and storage','1.3':'Networks, connections and protocols','1.4':'Network security','1.5':'Systems software','1.6':'Ethical, legal, cultural and environmental impacts',
 '2.1':'Algorithms','2.2':'Programming fundamentals','2.3':'Producing robust programs','2.4':'Boolean logic','2.5':'Programming languages and IDEs'
};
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
const bank = Object.entries(raw).flatMap(([topic, rows]) => rows.map(([prompt,answer,...rest]) => ({topic,prompt,answer,explanation:rest.pop(),options:[answer,...rest]})));
export {topics,bank};
