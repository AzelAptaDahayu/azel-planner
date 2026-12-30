/* Word families and word endings (suffixes) for the Vocab menu.
   One block = one family, base word first. One line = word | class | arti | a sentence that only this form fits.
   "+" shows where the ending starts (inspira+tion). Classes: v verb, n noun, p noun for a person, a adjective, d adverb.
   Optional 5th part "x:word" keeps a word out of the answer choices when it could also fit the sentence.
   Used by useit.js: word cards, "right form" questions in Review, and the Word endings lessons. */
(function(){
"use strict";
const RAW = `
inspire|v|menginspirasi|Her stories *inspire* me to write more.
inspira+tion|n|inspirasi|I get a lot of *inspiration* from the sea.
inspir+ing|a|yang menginspirasi|This book is really *inspiring*. You should read it.
inspir+ed|a|terinspirasi|After the film, I felt really *inspired*.

admire|v|mengagumi|I *admire* people who wake up early every day.
admira+tion|n|rasa kagum|Everyone looked at her with *admiration*.
admir+able|a|patut dikagumi|Your patience is really *admirable*.
admir+er|p|pengagum (orangnya)|She got flowers from a secret *admirer*.

courage|n|keberanian|It takes *courage* to speak in front of people.
courage+ous|a|berani|It was *courageous* of her to tell the truth.
courageous+ly|d|dengan berani|He *courageously* jumped in to save the child.

encourage|v|menyemangati, mendorong|Good teachers *encourage* their students to ask questions.
encourage+ment|n|dorongan, semangat|Thank you for your kind words and *encouragement*.
encourag+ing|a|memberi semangat|The test result was very *encouraging*.

intense|a|sangat kuat, hebat|The heat at noon is really *intense*.|x:intensive
intens+ive|a|intensif, padat|I took an *intensive* English course for two weeks.|x:intense
intensive+ly|d|secara intensif|The team trained *intensively* before the final.
intens+ity|n|kekuatan, intensitas|The *intensity* of the rain surprised us.

able|a|bisa, mampu|Will you be *able* to come tonight?
abil+ity|n|kemampuan|She has the *ability* to stay calm.
enable|v|memungkinkan|Good notes *enable* you to study faster.

decide|v|memutuskan|I can't *decide* what to eat.
deci+sion|n|keputusan|It was a difficult *decision*.
deci+sive|a|tegas|We need a *decisive* leader.

create|v|membuat, menciptakan|It's easy to *create* an account.
creat+ive|a|kreatif|My roommate is very *creative*.
creativ+ity|n|kreativitas|Drawing is good for your *creativity*.
creat+or|p|kreator (orangnya)|He is a video *creator* with a million followers.

educate|v|mendidik|Schools should *educate* children about the sea.
educa+tion|n|pendidikan|A good *education* can change someone's life.
education+al|a|bersifat mendidik|The museum trip was fun and *educational*.
educat+ed|a|berpendidikan|She is smart and well *educated*.

inform|v|memberi tahu|Please *inform* us if you will be late.
informa+tion|n|informasi|The website gives useful *information*.
informa+tive|a|informatif|The guide's talk was very *informative*.

improve|v|memperbaiki, meningkat|I want to *improve* my speaking.
improve+ment|n|peningkatan, perbaikan|I can see a big *improvement* in your writing.

enjoy|v|menikmati|I *enjoy* cooking for my friends.
enjoy+ment|n|kesenangan|I read for *enjoyment*, not for marks.
enjoy+able|a|menyenangkan|We had a very *enjoyable* evening.

develop|v|mengembangkan|You can *develop* this skill with practice.
develop+ment|n|perkembangan|Sleep is important for a child's *development*.
develop+er|p|pengembang (orangnya)|He works as a game *developer*.

agree|v|setuju|I completely *agree* with you.
agree+ment|n|kesepakatan|Both sides signed the *agreement*.

manage|v|mengatur, mengelola|How do you *manage* your time?
manage+ment|n|pengaturan, manajemen|Good time *management* makes life easier.
manag+er|p|manajer (orangnya)|Ask the *manager*. He has the key.
manage+able|a|bisa diatur, tidak berat|Break the work into *manageable* parts.

happy|a|bahagia, senang|The children look *happy*.
happi+ness|n|kebahagiaan|Money can't buy *happiness*.
happi+ly|d|dengan bahagia|They lived *happily* in a small village.

sad|a|sedih|The ending of the film was really *sad*.
sad+ness|n|kesedihan|There was *sadness* in her voice.
sad+ly|d|sayangnya|*Sadly*, the café has closed.

kind|a|baik hati|Thank you, that's very *kind* of you.
kind+ness|n|kebaikan|I will never forget your *kindness*.
kind+ly|d|dengan baik hati|She *kindly* offered me a seat.

aware|a|sadar, tahu|I wasn't *aware* of the new rule.
aware+ness|n|kesadaran|The poster raises *awareness* of plastic waste.

weak|a|lemah|My legs felt *weak* after the run.
weak+ness|n|kelemahan|Spelling is my biggest *weakness*.
weak+en|v|melemahkan|Too little sleep can *weaken* your body.

dark|a|gelap|It gets *dark* at half past six.
dark+ness|n|kegelapan|We couldn't see anything in the *darkness*.
dark+en|v|menjadi gelap|The sky began to *darken* before the storm.

ill|a|sakit|He was too *ill* to travel.
ill+ness|n|penyakit|The *illness* kept him in bed for a week.

popular|a|populer|This beach is *popular* with surfers.
popular+ity|n|kepopuleran|The *popularity* of this song surprised everyone.

possible|a|mungkin|Is it *possible* to change the date?
possibil+ity|n|kemungkinan|There is a *possibility* of rain tonight.
possib+ly|d|barangkali|Could you *possibly* help me with this?

responsible|a|bertanggung jawab|Who is *responsible* for the keys?
responsibil+ity|n|tanggung jawab|Looking after a pet is a big *responsibility*.
responsib+ly|d|dengan bertanggung jawab|Please use the internet *responsibly*.

act|v|bertindak|We must *act* now to save the reef.
act+ive|a|aktif|My neighbour is seventy and still very *active*.
activ+ity|n|kegiatan|Swimming is my favourite *activity*.
active+ly|d|secara aktif|She *actively* takes part in class.

important|a|penting|Breakfast is *important* for me.
import+ance|n|pentingnya|He talked about the *importance* of sleep.
important+ly|d|yang penting|More *importantly*, nobody was hurt.

differ|v|berbeda|Our opinions often *differ*.
differ+ent|a|berbeda|Every island has a *different* character.
differ+ence|n|perbedaan|What is the *difference* between the two rooms?
different+ly|d|dengan cara berbeda|I would do it *differently* next time.

confident|a|percaya diri|She looks very *confident* on stage.
confid+ence|n|kepercayaan diri|Practice gives you *confidence*.
confident+ly|d|dengan percaya diri|She answered every question *confidently*.

perform|v|tampil|The band will *perform* on Saturday.
perform+ance|n|penampilan|Their *performance* lasted two hours.
perform+er|p|penampil (orangnya)|She is a great *performer* on stage.

patient|a|sabar|Please be *patient* with me.
pati+ence|n|kesabaran|Fishing needs a lot of *patience*.
patient+ly|d|dengan sabar|They waited *patiently* in line.

teach|v|mengajar|She can *teach* you how to swim.
teach+er|p|guru (orangnya)|My favourite *teacher* was funny.

translate|v|menerjemahkan|Can you *translate* this menu for me?
transla+tion|n|terjemahan|The English *translation* of this book is good.
translat+or|p|penerjemah (orangnya)|She works as a *translator* at the embassy.

tour|n|tur, jalan-jalan|We joined a walking *tour* of the old town.
tour+ist|p|turis (orangnya)|A *tourist* asked me for directions.
tour+ism|n|pariwisata|*Tourism* creates many jobs on the island.

economy|n|perekonomian|Small shops are good for the local *economy*.
econom+ist|p|ekonom (orangnya)|She wants to work as an *economist*.
econom+ic|a|ekonomi (tentang ekonomi)|The country faces serious *economic* problems.
economic+al|a|hemat, irit|A motorbike is more *economical* than a car.

assist|v|membantu|Our staff will *assist* you with your bags.
assist+ant|p|asisten (orangnya)|She works as an *assistant* to the manager.
assist+ance|n|bantuan|Call this number if you need *assistance*.

accept|v|menerima|I'm happy to *accept* your invitation.
accept+able|a|bisa diterima|Coming late every day is not *acceptable*.
accept+ance|n|penerimaan|He got his *acceptance* letter yesterday.

rely|v|mengandalkan|You can always *rely* on me.
reli+able|a|bisa diandalkan|We need a *reliable* boat for the trip.
reliabil+ity|n|keandalan|The brand is famous for its *reliability*.

comfort|n|kenyamanan|I chose these shoes for *comfort*, not for style.
comfort+able|a|nyaman|This chair is so *comfortable*.
comfortab+ly|d|dengan nyaman|Ten people can sit *comfortably* in this room.

afford|v|mampu membeli|I can't *afford* a new laptop this year.
afford+able|a|terjangkau|We found an *affordable* place to stay.

access|v|mengakses|You can *access* the files from your phone.
access+ible|a|mudah dijangkau|The beach is only *accessible* by boat.

use|v|memakai|You can *use* my charger.
use+ful|a|berguna|Thanks! Your advice was very *useful*.|x:useless
use+less|a|tidak berguna|This old phone is *useless*. It can't even make calls.|x:useful
us+er|p|pengguna (orangnya)|Every *user* needs a password.

care|v|peduli|I really *care* about my friends.
care+ful|a|hati-hati|Be *careful*, the floor is wet.
care+less|a|ceroboh|He made a lot of *careless* mistakes.
careful+ly|d|dengan hati-hati|Read the question *carefully* before you answer.

help|v|membantu|Can you *help* me with this box?
help+ful|a|suka membantu|The staff were friendly and *helpful*.
help+less|a|tidak berdaya|The baby turtle looked small and *helpless*.

harm|n|bahaya, kerugian|A little sun does no *harm*.
harm+ful|a|berbahaya|Some sun creams are *harmful* to the reef.
harm+less|a|tidak berbahaya|Don't be scared, this snake is *harmless*.

pain|n|rasa sakit|I felt a sharp *pain* in my foot.
pain+ful|a|menyakitkan|The sunburn was really *painful*. I couldn't sleep.
pain+less|a|tidak sakit|Don't worry, the test is quick and *painless*.

power|n|kekuatan, listrik|The storm cut the *power* for two days.
power+ful|a|kuat, berpengaruh|It was a short but *powerful* speech.
power+less|a|tidak berdaya|The waves were too big. We felt *powerless*.

beauty|n|keindahan|We stopped to enjoy the *beauty* of the lake.
beauti+ful|a|indah|What a *beautiful* morning!
beautiful+ly|d|dengan indah|She sings *beautifully*.

stress|n|stres, tekanan|Too much *stress* is bad for your sleep.
stress+ful|a|bikin stres|Exam week is always *stressful*.
stress+ed|a|merasa stres|You look *stressed*. Take a short break.

hope|v|berharap|I *hope* you have a great trip.
hope+ful|a|penuh harapan|We are *hopeful* that the weather will get better.|x:hopeless
hope+less|a|payah, tanpa harapan|I'm *hopeless* at drawing, but I still like it.|x:hopeful
hopeful+ly|d|semoga|*Hopefully*, the rain will stop soon.

danger|n|bahaya|The sign warns people of the *danger*.
danger+ous|a|berbahaya|It's *dangerous* to swim here at night.
dangerous+ly|d|secara berbahaya|He was driving *dangerously* fast.

mystery|n|misteri|The story is a *mystery* about a lost ship.
myster+ious|a|misterius|There was something *mysterious* about that old house.
mysterious+ly|d|secara misterius|The key *mysteriously* disappeared.

adventure|n|petualangan|The trip was a real *adventure*.
adventur+ous|a|suka petualangan|My friend is *adventurous* and tries every food.

fame|n|ketenaran|He found *fame* after one video.
fam+ous|a|terkenal|Padang is *famous* for its food.

curious|a|penasaran|I'm *curious* about your new job.
curios+ity|n|rasa penasaran|I opened the box out of *curiosity*.
curious+ly|d|dengan penasaran|The cat looked *curiously* at the crab.

tradition|n|tradisi|Eating together is a *tradition* in our village.
tradition+al|a|tradisional|They wore *traditional* clothes at the wedding.
traditional+ly|d|secara tradisional|This dish is *traditionally* served on a banana leaf.

environment|n|lingkungan|Plastic is bad for the *environment*.
environment+al|a|tentang lingkungan|The group works on *environmental* problems.
environmental+ly|d|terhadap lingkungan|We use *environmentally* friendly bags.

nature|n|alam|I feel calm when I'm in *nature*.
natur+al|a|alami|The soap is made from *natural* ingredients.
natural+ly|d|secara alami|Her hair is *naturally* curly.

culture|n|budaya|I love learning about Minang *culture*.
cultur+al|a|tentang budaya|The city has many *cultural* events.

music|n|musik|We listened to live *music* on the beach.
music+al|a|musik (berkaitan dengan musik)|He can play three *musical* instruments.
music+ian|p|musisi (orangnya)|The *musician* forgot his guitar at home.

science|n|ilmu pengetahuan|I liked *science* at school.
scientif+ic|a|ilmiah|There is no *scientific* proof for that.
scient+ist|p|ilmuwan (orangnya)|The *scientist* studies coral reefs.

art|n|seni|The café walls are full of local *art*.
art+ist|p|seniman (orangnya)|The *artist* painted the sea in ten minutes.
artist+ic|a|berjiwa seni|My roommate is really *artistic*.

energy|n|tenaga|I have no *energy* in the afternoon.
energet+ic|a|penuh tenaga|The kids are so *energetic* in the morning.

attract|v|menarik|The festival will *attract* many visitors.
attract+ive|a|menarik|The hotel offers an *attractive* price.
attrac+tion|n|tempat menarik|The waterfall is the main *attraction* here.

persuade|v|membujuk|I tried to *persuade* her to come.
persua+sion|n|bujukan|It took a lot of *persuasion*, but she said yes.
persua+sive|a|pandai meyakinkan|He is a very *persuasive* speaker.

bore|v|membuat bosan|I don't want to *bore* you with the details.
bor+ing|a|membosankan (halnya)|The film was so *boring* that I fell asleep.
bor+ed|a|merasa bosan (orangnya)|I was *bored*, so I went for a walk.
bore+dom|n|rasa bosan|He ate snacks out of *boredom*.

interest|n|minat|She has a great *interest* in music.
interest+ing|a|menarik (halnya)|I read an *interesting* article today.
interest+ed|a|tertarik (orangnya)|Are you *interested* in joining us?

tire|v|membuat lelah|Long meetings *tire* me quickly.
tir+ing|a|melelahkan (halnya)|The trip was long and *tiring*.
tir+ed|a|lelah (orangnya)|I'm too *tired* to cook tonight.

excite|v|membuat bersemangat|New places always *excite* me.
excit+ing|a|seru (halnya)|The last match was really *exciting*.
excit+ed|a|bersemangat (orangnya)|I'm so *excited* about the trip!
excite+ment|n|kegembiraan|The children screamed with *excitement*.

confuse|v|membuat bingung|Too many choices *confuse* me.
confus+ing|a|membingungkan (halnya)|The map is *confusing*. I can't find the hotel.
confus+ed|a|bingung (orangnya)|I'm *confused*. Can you explain it again?
confu+sion|n|kebingungan|There was some *confusion* about the time.

relax|v|bersantai|I like to *relax* at the beach.
relax+ing|a|bikin santai (halnya)|Listening to the waves is so *relaxing*.
relax+ed|a|merasa santai (orangnya)|He looked so *relaxed* on the beach.
relaxa+tion|n|relaksasi|She does yoga for *relaxation*.

disappoint|v|mengecewakan|I don't want to *disappoint* my team.
disappoint+ing|a|mengecewakan (halnya)|The food looked nice, but the taste was *disappointing*.
disappoint+ed|a|kecewa (orangnya)|We were *disappointed* when the boat was cancelled.
disappoint+ment|n|kekecewaan|She tried to hide her *disappointment*.

motivate|v|memotivasi|Small wins *motivate* me to continue.
motiva+tion|n|motivasi|I lost my *motivation* halfway.
motivat+ed|a|termotivasi (orangnya)|I was so *motivated* that I finished early.

surprise|n|kejutan|The party was a big *surprise* for her.
surpris+ing|a|mengejutkan (halnya)|The result was *surprising*. Nobody expected it.
surpris+ed|a|terkejut (orangnya)|I was *surprised* to see you there.

quick|a|cepat|I had a *quick* shower.
quick+ly|d|dengan cepat|She finished her food *quickly*.

easy|a|mudah|The recipe is really *easy*.
easi+ly|d|dengan mudah|You can *easily* walk there in ten minutes.

modern|a|modern|They live in a *modern* flat.
modern+ise|v|memodernkan|The city wants to *modernise* the old market.

organ+ise|v|mengatur, menyelenggarakan|We *organise* a beach clean-up every month.
organisa+tion|n|organisasi|She joined a student *organisation*.
organis+ed|a|rapi, teratur|My desk is clean and *organised*.
organis+er|p|penyelenggara (orangnya)|The event *organiser* checked the sound twice.|x:organisation

special|a|istimewa|Today is a *special* day.
special+ise|v|punya keahlian khusus di|They *specialise* in fresh seafood.
special+ist|p|ahli (orangnya)|You should see a *specialist* about your back.

real|a|asli, nyata|Is this a *real* pearl?
real+ity|n|kenyataan|In *reality*, it was much harder.
real+ly|d|benar-benar|I *really* like this song.
real+ise|v|menyadari|I didn't *realise* how late it was.

memory|n|ingatan, kenangan|I have a good *memory* for faces.
memor+ise|v|menghafal|Don't just *memorise* the word. Use it!
memor+able|a|berkesan, patut diingat|It was a *memorable* holiday.

simple|a|sederhana|It's a *simple* recipe with three ingredients.
simpl+ify|v|menyederhanakan|The plan is too long. Let's *simplify* it.
simplic+ity|n|kesederhanaan|I love the *simplicity* of island life.
simp+ly|d|cukup, hanya|To start, *simply* press the green button.

clear|a|jelas, jernih|The water is so *clear* today.
clar+ify|v|memperjelas|Could you *clarify* what you mean?
clar+ity|n|kejelasan|The photo has great colour and *clarity*.
clear+ly|d|dengan jelas|Please speak slowly and *clearly*.

ident+ify|v|mengenali|Can you *identify* this bird?
ident+ity|n|identitas|This card proves your *identity*.

qual+ify|v|lolos, memenuhi syarat|We hope to *qualify* for the final.
qualifica+tion|n|kualifikasi|What *qualification* do you need for this job?
qualifi+ed|a|berkualifikasi|He is a *qualified* diving teacher.

wide|a|lebar|The river is deep and *wide*.
wid+en|v|melebarkan|They plan to *widen* the road.
wide+ly|d|secara luas|English is *widely* spoken here.
wid+th|n|lebar (ukurannya)|What is the *width* of this table?

strong|a|kuat|The coffee here is really *strong*.
streng+th|n|kekuatan|Patience is her biggest *strength*.
strength+en|v|memperkuat|Walking can *strengthen* your legs.
strong+ly|d|dengan kuat, sangat|I *strongly* agree with this idea.

short|a|pendek, singkat|Let's take a *short* break.
short+en|v|memperpendek|Can you *shorten* this text to fifty words?
short+age|n|kekurangan|There was a *shortage* of clean water after the storm.
short+ly|d|sebentar lagi|The doctor will see you *shortly*.

health|n|kesehatan|Walking is good for your *health*.
health+y|a|sehat|She eats a *healthy* breakfast.

friend|n|teman|She is my best *friend*.
friend+ly|a|ramah|The people here are very *friendly*.
friend+ship|n|persahabatan|Their *friendship* started in primary school.

succeed|v|berhasil|You will *succeed* if you keep trying.
success|n|kesuksesan|The event was a great *success*.
success+ful|a|sukses|He runs a *successful* café.
successful+ly|d|dengan sukses|They *successfully* crossed the river.

compete|v|bersaing, bertanding|Ten teams will *compete* next week.
competi+tion|n|lomba, persaingan|Our team won second place in the *competition*.
competi+tive|a|sengit, kompetitif|The job market is very *competitive*.
competit+or|p|peserta, pesaing (orangnya)|She was the youngest *competitor* in the race.

depend|v|bergantung|It will *depend* on the weather.
independ+ent|a|mandiri|Living alone made me more *independent*.
independ+ence|n|kemandirian, kemerdekaan|Indonesia celebrates its *independence* in August.
independent+ly|d|secara mandiri|He can now work *independently*.

safe|a|aman|Is it *safe* to walk here at night?
safe+ty|n|keselamatan|Your *safety* is our first priority.
safe+ly|d|dengan selamat|Everyone arrived *safely*.

prefer|v|lebih suka|I *prefer* tea to coffee.
prefer+ence|n|pilihan, kesukaan|Do you have a *preference* for window or aisle seats?
prefer+able|a|lebih baik|A quiet room is *preferable* for studying.

vary|v|berbeda-beda|Prices *vary* from shop to shop.
vari+ety|n|berbagai macam|The market sells a *variety* of fruit.
vari+ous|a|bermacam-macam|We tried *various* local dishes.

imagine|v|membayangkan|Can you *imagine* life without the internet?
imagina+tion|n|imajinasi|Reading feeds your *imagination*.
imagina+tive|a|imajinatif|It was a very *imaginative* story.

communicate|v|berkomunikasi|We *communicate* mostly by email.
communica+tion|n|komunikasi|Good *communication* saves time.
communica+tive|a|komunikatif|The new guide is friendly and *communicative*.

honest|a|jujur|To be *honest*, I didn't like the film.
honest+y|n|kejujuran|I really value *honesty* in a friend.
honest+ly|d|dengan jujur|Please answer *honestly*.

explain|v|menjelaskan|Could you *explain* the rules again?
explana+tion|n|penjelasan|Her *explanation* was easy to follow.

recommend|v|merekomendasikan|Which dish do you *recommend*?
recommenda+tion|n|rekomendasi|We chose this place on a friend's *recommendation*.

pollute|v|mencemari|Some factories *pollute* the river.
pollu+tion|n|polusi|Air *pollution* is worse in big cities.
pollut+ed|a|tercemar|Don't swim there, the water is *polluted*.

employ|v|mempekerjakan|The hotel plans to *employ* more local people.
employ+ee|p|karyawan (yang bekerja)|He is a new *employee*, so everything is new for him.|x:employer
employ+er|p|pemberi kerja (bosnya)|My *employer* pays me at the end of the month.|x:employee
employ+ment|n|lapangan kerja|Tourism gives *employment* to many people.

treat|v|memperlakukan|They *treat* every guest like a friend.
treat+ment|n|perawatan|The *treatment* takes about one hour.

pay|v|membayar|You can *pay* by card.
pay+ment|n|pembayaran|We need your *payment* before Friday.

analyse|v|menganalisis|Let's *analyse* the results before we decide.
analy+sis|n|analisis|Her *analysis* of the problem was very clear.
anal+yst|p|analis (orangnya)|He works as a data *analyst* at a bank.
analytic+al|a|analitis|You need good *analytical* skills for this job.

category|n|kategori|Which *category* does this book belong to?
categor+ise|v|mengelompokkan|We *categorise* the photos by date.

compare|v|membandingkan|Don't *compare* yourself with other people.
compar+ison|n|perbandingan|The article makes a *comparison* between two cities.
compar+able|a|sebanding|The two hotels are *comparable* in price.

conclude|v|menyimpulkan|What can we *conclude* from this story?
conclu+sion|n|kesimpulan|We came to the same *conclusion*.
conclu+sive|a|meyakinkan, pasti|There is no *conclusive* answer yet.

consume|v|mengonsumsi|We *consume* too much sugar every day.
consump+tion|n|konsumsi|Water *consumption* goes up in the dry season.
consum+er|p|konsumen (orangnya)|As a *consumer*, I always check the price first.

distribute|v|membagikan|Volunteers *distribute* food to the villages.
distribu+tion|n|pembagian, penyaluran|The *distribution* of food took three days.
distribut+or|p|penyalur (orangnya)|The shop buys its drinks from a local *distributor*.

evident|a|jelas terlihat|It was *evident* that she was tired.
evid+ence|n|bukti|There is no *evidence* that he took it.
evident+ly|d|rupanya|*Evidently*, nobody had read the message.

fluctuate|v|naik turun|Prices *fluctuate* a lot during the holidays.
fluctua+tion|n|naik turunnya|There is always some *fluctuation* in the number of guests.

govern|v|memerintah|It isn't easy to *govern* a big country.
govern+ment|n|pemerintah|Both local and national *government* should help.
govern+or|p|gubernur (orangnya)|He became the *governor* of West Sumatra at forty-five.

increase|v|naik, meningkat|Ticket prices *increase* every holiday.
increas+ing|a|yang makin banyak|An *increasing* number of people work from home.
increasing+ly|d|makin, semakin|It is *increasingly* hard to find a cheap room.

major|a|besar, utama|Traffic is a *major* problem in big cities.
major+ity|n|sebagian besar|The *majority* of my friends use the same app.

measure|v|mengukur|We need to *measure* the room before we buy a table.
measure+ment|n|ukuran|Check every *measurement* twice before you cut the wood.
measur+able|a|bisa diukur|Set a *measurable* goal, for example ten pages a day.

society|n|masyarakat|Teachers play an important role in *society*.
soci+al|a|sosial|I try to spend less time on *social* media.
social+ly|d|secara sosial|It is not *socially* acceptable to shout in a library.
social+ise|v|bergaul|I like to *socialise* with new friends at events.

solve|v|memecahkan|It took an hour to *solve* the problem.
solu+tion|n|solusi|We finally found a *solution*.
solv+able|a|bisa diselesaikan|Don't worry, the problem is *solvable*.

statistic|n|data statistik|One *statistic* in the report surprised me.
statistic+al|a|berupa statistik|The report uses *statistical* data from last year.
statistical+ly|d|secara statistik|*Statistically*, flying is safer than driving.

trend|n|tren|Working from cafés is a new *trend*.
trend+y|a|kekinian|They met at a *trendy* café near the beach.

achieve|v|mencapai, meraih|You can *achieve* a lot with ten minutes a day.
achieve+ment|n|pencapaian|Winning second place was a big *achievement* for us.
achiev+able|a|bisa dicapai|Three words a day is an *achievable* goal.

argue|v|berdebat|My neighbours *argue* every morning.
argu+ment|n|perdebatan, argumen|They had an *argument* about the music.
arguab+ly|d|bisa dibilang|He is *arguably* the best surfer on the island.

consider|v|mempertimbangkan|Please *consider* my idea before you say no.
considera+tion|n|pertimbangan|After some *consideration*, we chose the cheaper room.
consider+able|a|cukup besar|The trip takes a *considerable* amount of time.
considerab+ly|d|jauh, cukup banyak|This phone is *considerably* faster than my old one.
consider+ate|a|perhatian|It was *considerate* of you to wait for me.

demonstrate|v|memperagakan|The teacher will *demonstrate* how the machine works.
demonstra+tion|n|peragaan|The cook gave a short *demonstration*.

describe|v|menggambarkan|Can you *describe* your hometown?
descrip+tion|n|gambaran, deskripsi|The website has a short *description* of each room.
descrip+tive|a|deskriptif|His writing is very *descriptive*.

illustrate|v|memberi gambaran|Let me *illustrate* my point with an example.
illustra+tion|n|ilustrasi, gambar|The book has a colourful *illustration* on every page.
illustrat+or|p|ilustrator (orangnya)|She works as an *illustrator* for children's books.

implement|v|menerapkan|The school will *implement* the new rule in May.
implementa+tion|n|penerapan|The *implementation* of the new rule was slow.

indicate|v|menunjukkan|Dark clouds usually *indicate* rain.
indica+tion|n|tanda|He gave no *indication* that he was angry.

influence|v|memengaruhi|Friends can *influence* the way we speak.
influenti+al|a|berpengaruh|She is one of the most *influential* writers in Asia.
influenc+er|p|influencer (orangnya)|The hotel invited a travel *influencer* to stay for free.

lead|v|memimpin|I was asked to *lead* the team.
lead+er|p|pemimpin (orangnya)|A good *leader* listens first.
leader+ship|n|kepemimpinan|The course teaches *leadership* and teamwork.
lead+ing|a|terkemuka|He is a *leading* expert on sea life.

observe|v|mengamati|We sat quietly to *observe* the birds.
observa+tion|n|pengamatan|That is an interesting *observation*.
observ+er|p|pengamat (orangnya)|I went to the meeting only as an *observer*.
observ+ant|a|jeli|You noticed my new glasses! You are so *observant*.

propose|v|mengusulkan|I'd like to *propose* a new plan.
propos+al|n|usulan, proposal|They accepted our *proposal*.

represent|v|mewakili|She will *represent* our campus in the competition.
representa+tion|n|penggambaran|The painting is a beautiful *representation* of village life.
representa+tive|p|perwakilan (orangnya)|Each class sends one *representative* to the meeting.

suggest|v|menyarankan|What do you *suggest* for dinner?
sugges+tion|n|saran|Thanks for the *suggestion*!

summar+ise|v|merangkum|Can you *summarise* the book in two sentences?
summary|n|rangkuman|I wrote a short *summary* of the chapter.

support|v|mendukung|My friends always *support* my ideas.
support+ive|a|suka mendukung|My classmates are very *supportive*.
support+er|p|pendukung (orangnya)|He is a big *supporter* of the local football club.

appear|v|muncul|Dolphins often *appear* near the boat in the morning.
appear+ance|n|penampilan|Don't judge people by their *appearance*.
appar+ent|a|jelas terlihat|The reason soon became *apparent*.
apparent+ly|d|rupanya, katanya|*Apparently*, the boat left an hour ago.

consistent|a|konsisten|If you want results, be *consistent*.
consist+ency|n|konsistensi|For a new habit, *consistency* is more important than talent.
consistent+ly|d|secara konsisten|She has *consistently* arrived on time this year.

drama|n|drama|I watched a Korean *drama* last night.
dramat+ic|a|drastis, dramatis|There was a *dramatic* change in the weather.
dramatical+ly|d|secara drastis|My screen time dropped *dramatically* this month.

effect|n|efek, pengaruh|Coffee has a strong *effect* on me.
effect+ive|a|efektif|Short breaks are an *effective* way to stay focused.
effective+ly|d|secara efektif|How can I study more *effectively*?

gradual|a|bertahap|Learning a language is a *gradual* process.
gradual+ly|d|perlahan-lahan|The rain *gradually* stopped.

margin+al|a|sangat kecil|The difference in price is only *marginal*.
marginal+ly|d|sedikit sekali|This room is *marginally* bigger than the other one.

note|v|mencatat, memperhatikan|Please *note* that the office closes at four.
not+able|a|patut dicatat, menonjol|Everyone came, with one *notable* exception.
notab+ly|d|terutama|Some subjects, most *notably* maths, need daily practice.

dominate|v|mendominasi|Don't let one person *dominate* the conversation.
domin+ant|a|dominan|Blue is the *dominant* colour in my room.|x:predominant
predomin+ant|a|yang utama, paling banyak|Surfing is the *predominant* reason why guests come here.|x:dominant
predominant+ly|d|sebagian besar|The guests are *predominantly* surfers from Australia.

rapid|a|cepat, pesat|The town has seen *rapid* growth.
rapid+ly|d|dengan cepat|Technology is changing *rapidly*.

relevant|a|berkaitan, relevan|Please only ask *relevant* questions.
relev+ance|n|kaitannya|I don't see the *relevance* of that question.

sharp|a|tajam|Be careful, the knife is *sharp*.
sharp+ly|d|secara tajam|Prices rose *sharply* before the holiday.
sharp+en|v|menajamkan|I need to *sharpen* my pencil.

significant|a|besar, penting|There is a *significant* difference between the two.
significant+ly|d|secara signifikan|My English has improved *significantly*.
signific+ance|n|arti penting|Many people don't understand the *significance* of sleep.

slight|a|sedikit, kecil|I have a *slight* headache.
slight+ly|d|sedikit|The second test was *slightly* easier.

steady|a|stabil, tetap|She has a *steady* job at the hotel.
steadi+ly|d|secara stabil|The number of visitors has grown *steadily*.

substanti+al|a|besar, banyak|They saved a *substantial* amount of time.
substantial+ly|d|jauh, secara besar|The new room is *substantially* bigger.

sustain|v|mempertahankan|It's hard to *sustain* a new habit without support.
sustain+able|a|berkelanjutan|The resort uses *sustainable* energy from the sun.
sustainabil+ity|n|keberlanjutan|The company cares about *sustainability*.

vision|n|penglihatan|Too much screen time can hurt your *vision*.
vis+ible|a|terlihat|The island is *visible* from the beach.
visib+ly|d|jelas terlihat|He was *visibly* nervous before the speech.
visibil+ity|n|jarak pandang|The *visibility* underwater was great today.

approximate|a|kira-kira|What is the *approximate* cost of the trip?
approximate+ly|d|kira-kira, sekitar|The boat ride takes *approximately* two hours.

relate|v|merasa cocok, menghubungkan|I can really *relate* to that song.
relation+ship|n|hubungan|They have a good *relationship* with their neighbours.
relative+ly|d|cukup, relatif|The exam was *relatively* easy.

subsequent|a|berikutnya|The first try failed, but *subsequent* tries went well.
subsequent+ly|d|kemudian|He missed the boat and *subsequently* booked a new one.
`;

/* the endings: what they do, explained in Bahasa Indonesia, and the words that practise them */
const ENDS = [
  {id:"tion", end:"-tion, -sion", to:"n", job:"verb → noun", arti:"hal atau hasil dari perbuatannya",
    tip:"Huruf e di akhir hilang: <b>educate → education</b>. Kalau verb berakhir -de, sering jadi -sion: <b>decide → decision</b>.",
    words:"inspiration decision education information conclusion solution explanation pollution translation competition motivation suggestion recommendation communication description relaxation"},
  {id:"ment", end:"-ment", to:"n", job:"verb → noun", arti:"hal atau hasil dari perbuatannya",
    tip:"Biasanya tinggal ditempel: <b>enjoy → enjoyment</b>. Yang beda: <b>argue → argument</b>, huruf e hilang.",
    words:"improvement enjoyment development agreement management achievement argument government payment treatment excitement disappointment encouragement measurement employment"},
  {id:"ness", end:"-ness", to:"n", job:"adjective → noun", arti:"keadaan atau sifatnya",
    tip:"Huruf y di akhir berubah jadi i: <b>happy → happiness</b>.",
    words:"happiness kindness sadness awareness weakness darkness illness"},
  {id:"ity", end:"-ity", to:"n", job:"adjective → noun", arti:"sifat, kemampuan atau keadaannya",
    tip:"-able dan -ible berubah jadi -ability dan -ibility: <b>able → ability</b>, <b>possible → possibility</b>.",
    words:"ability popularity possibility responsibility creativity activity curiosity majority reality simplicity clarity intensity reliability visibility sustainability"},
  {id:"ance", end:"-ance, -ence", to:"n", job:"adjective or verb → noun", arti:"hal atau sifatnya",
    tip:"Pasangannya -ant dan -ent: <b>important → importance</b>, <b>different → difference</b>.",
    words:"importance difference confidence performance patience appearance assistance independence preference evidence relevance significance acceptance"},
  {id:"er", end:"-er, -or, -ist, -ant", to:"p", job:"the person who does it", arti:"orang yang melakukan atau ahlinya",
    tip:"<b>employer</b> = yang memberi kerja (bos), <b>employee</b> = yang bekerja (karyawan).",
    words:"teacher manager leader developer supporter consumer influencer translator creator competitor assistant tourist economist scientist artist specialist employer"},
  {id:"able", end:"-able, -ible", to:"a", job:"verb → adjective", arti:"bisa atau patut di-...",
    tip:"<b>accept → acceptable</b> = bisa diterima, <b>admire → admirable</b> = patut dikagumi. Huruf y berubah jadi i: <b>rely → reliable</b>. Yang beda: <b>comfortable</b> = nyaman.",
    words:"acceptable reliable affordable achievable manageable measurable solvable enjoyable comfortable memorable admirable accessible visible sustainable"},
  {id:"ful", end:"-ful and -less", to:"a", job:"noun → adjective", arti:"-ful = penuh atau punya, -less = tanpa",
    tip:"Ditulis dengan satu l: <b>careful</b>. Pasangan lawannya: <b>harmful</b> = berbahaya, <b>harmless</b> = tidak berbahaya.",
    words:"useful useless careful careless helpful helpless harmful harmless painful painless powerful powerless stressful beautiful successful hopeful"},
  {id:"ous", end:"-ous, -al, -ic", to:"a", job:"noun → adjective", arti:"punya sifat itu, atau tentang itu",
    tip:"<b>courage → courageous</b>, <b>nature → natural</b>, <b>energy → energetic</b>. Yang mirip: <b>economic</b> = tentang ekonomi, <b>economical</b> = hemat.",
    words:"courageous dangerous famous adventurous mysterious traditional environmental natural cultural musical social educational economic economical scientific artistic energetic dramatic"},
  {id:"ive", end:"-ive", to:"a", job:"verb or noun → adjective", arti:"punya sifat itu, cenderung begitu",
    tip:"<b>create → creative</b>, <b>effect → effective</b>. Yang mirip: <b>intense</b> = sangat kuat, <b>intensive</b> = padat dalam waktu singkat.",
    words:"creative attractive active effective competitive supportive informative persuasive intensive communicative imaginative descriptive decisive"},
  {id:"eding", end:"-ed or -ing", to:"a", job:"one verb, two adjectives", arti:"-ed = yang dirasakan orangnya, -ing = hal yang bikin perasaan itu",
    tip:"<b>I am bored</b> = aku bosan. <b>The film is boring</b> = filmnya membosankan. Awas: “I am boring” artinya aku orangnya membosankan.",
    words:"bored boring interested interesting inspired inspiring tired tiring excited exciting confused confusing relaxed relaxing disappointed disappointing surprised surprising"},
  {id:"ly", end:"-ly", to:"d", job:"adjective → adverb", arti:"dengan cara begitu, atau setinggi apa tingkatnya",
    tip:"Huruf y berubah jadi i: <b>easy → easily</b>. Pengecualian: <b>good → well</b>, <b>fast → fast</b>, <b>hard → hard</b>. Dan <b>friendly</b> itu adjective, bukan adverb.",
    words:"quickly easily carefully happily confidently clearly safely beautifully intensively rapidly steadily gradually slightly sharply significantly effectively"},
  {id:"ise", end:"-ise, -ify, -en", to:"v", job:"adjective or noun → verb", arti:"membuat jadi begitu",
    tip:"<b>modern → modernise</b>, <b>simple → simplify</b>, <b>wide → widen</b>. Orang Amerika menulis -ize: modernize.",
    words:"modernise organise summarise categorise memorise specialise realise socialise simplify clarify identify qualify widen strengthen shorten weaken sharpen darken"}
];

const FAMS = [], BY = {};
const uk = w => String(w || "").toLowerCase().trim().replace(/yz(e|ed|es|ing|er)$/, "ys$1").replace(/iz(e|ed|es|ing|er|ation|ations)$/, "is$1");
RAW.trim().split(/\n\s*\n/).forEach(block => {
  const fam = block.trim().split("\n").map(line => {
    const [w, pos, id, sent, x] = line.split("|");
    const cut = w.indexOf("+"), word = w.replace("+", "");
    return {word, pos, id, sent, end: cut < 0 ? "" : word.slice(cut), not: x ? x.replace("x:", "").split(",").map(s => s.trim()) : []};
  });
  FAMS.push(fam);
  fam.forEach(m => { if(!BY[m.word]) BY[m.word] = fam; });
});
ENDS.forEach(e => { e.words = e.words.split(/\s+/); });

window.__families = {FAMS, ENDS, of: w => BY[uk(w)] || null, member: w => { const f = BY[uk(w)]; return f ? f.find(m => m.word === uk(w)) || null : null; }};
})();
