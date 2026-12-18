'use strict';
// These are original fictional stories. The reading panel always retrieves the
// Arabic text from the same bundled passages as the reader.
// Data order: chapter, ayah, title, question, answer, alternative, connection,
// family discussion, two story paragraphs, gentle hint, accessible art description.
const kidStories=[
 [1,5,
 ['Lina at the microphone','لينا أمام الميكروفون'],
 ['Which part of Lina’s story matches the prayer for help in this ayah?','متى عملت لينا بمعنى الاستعانة بالله في الآية؟'],
 ['When she asked Allah to help her.','عندما طلبت العون من الله.'],
 ['When she took a slow breath.','عندما أخذت نفساً هادئاً.'],
 ['In Al-Fatihah we ask Allah for help. Lina did this in her own words before she began.','نطلب العون من الله في الفاتحة. فعلت لينا ذلك بكلماتها قبل أن تبدأ.'],
 ['What would you ask Allah for before trying something new?','ماذا تطلب من الله قبل تجربة شيء جديد؟'],
 ['The teacher called Lina’s name. It was her first time reciting at school. Her knees shook as she stepped up to the microphone.','نادت المعلّمة لينا. كانت هذه أول مرة تتلو فيها القرآن أمام المدرسة. ارتجفت ركبتاها وهي تقترب من الميكروفون.'],
 ['Lina remembered Al-Fatihah. “O Allah, help me,” she whispered. She took a slow breath. Her knees still shook a little, but her first words came out clearly.','تذكّرت لينا سورة الفاتحة، وهمست «يا ربّ، أعنّي». أخذت نفساً هادئاً. بقيت ركبتاها ترتجفان قليلاً، لكنّها بدأت التلاوة بصوت واضح.'],
 ['A breath helped her settle. Who did she speak to in her du’a?','ساعدها التنفّس على الهدوء. إلى مَن توجّهت بالدعاء؟'],
 ['Lina pauses to make du’a beside a microphone on a school stage.','لينا تدعو الله قرب الميكروفون على مسرح المدرسة.']],
 [94,5,
 ['The wobbly bicycle','الدراجة المتمايلة'],
 ['What made riding a little easier while it was still hard?','ما الذي سهّل على عمر ركوب الدراجة وهو لا يزال يتعلّم؟'],
 ['Baba steadied the seat.','أمسك بابا بالمقعد.'],['The handlebars wobbled.','تمايل المقود.'],
 ['The ayah tells us ease comes with hardship. Omar still had to balance, and Baba’s steady hand helped him try.','تذكّرنا الآية بأنّ مع العسر يسراً. كان التوازن ما زال صعباً على عمر، فوجد في يد أبيه ما يعينه على المحاولة.'],
 ['Where have you noticed a little ease in the middle of something difficult?','متى وجدت شيئاً من اليسر وأنت تواجه صعوبة؟'],
 ['Omar pushed one pedal. The handlebars wobbled. He put both feet down. “I’ll never get to the tree!”','ضغط عمر على الدوّاسة فتمايل المقود. وضع قدميه على الأرض وقال «لن أصل إلى الشجرة أبداً!»'],
 ['Baba held the seat. “Let’s try as far as the first leaf.” One turn, then two. Omar passed the leaf and laughed. “One more, Baba!”','أمسك بابا بالمقعد وقال «لنجرّب حتى أول ورقة على الطريق». دار العجل مرة ثم مرتين. تجاوز عمر الورقة وضحك «لنجرّب مرة أخرى يا بابا!»'],
 ['The wobble was the hard part. What helped Omar stay on the bicycle?','كان التمايل هو الجزء الصعب. ما الذي ساعد عمر على البقاء فوق الدراجة؟'],
 ['Omar tries to balance on his bicycle with his father beside him.','يحاول عمر التوازن على دراجته وأبوه بجانبه.']],
 [103,3,
 ['One more loop','عقدة أخرى'],
 ['Which words encouraged patience, as the ayah teaches?','أيّ كلمات شجّعت على الصبر كما تعلّمنا الآية؟'],
 ['“Take your time. I’ll wait.”','«خذ وقتك، سأنتظرك».'],['“The bell is ringing.”','«الجرس يرنّ».'],
 ['Al-Asr calls us to encourage one another to be patient. Sami gave his friend time and helped him keep trying.','تدعونا سورة العصر إلى التواصي بالصبر. أمهل سامي صديقه وشجّعه على المحاولة.'],
 ['How would you encourage a friend who needs longer than you do?','كيف تشجّع صديقاً يحتاج إلى وقت أطول منك؟'],
 ['“The bell is ringing,” Sami said. On the steps, his friend Ziad was still tying his shoe. The loop slipped out again.','قال سامي «الجرس يرنّ». كان صديقه زياد على الدرج يحاول ربط حذائه. أفلتت العقدة مرة أخرى.'],
 ['Ziad looked up. “Go ahead.” Sami sat beside him. “Take your time. I’ll wait.” One more loop, one little tug, and they walked in together.','رفع زياد رأسه وقال «اذهب أنت». جلس سامي بجانبه وقال «خذ وقتك، سأنتظرك». عقدة أخرى وشدّة صغيرة، ثم دخلا معاً.'],
 ['Which words helped Ziad keep trying?','أيّ كلمات ساعدت زياد على متابعة المحاولة؟'],
 ['Two school friends wait together while one ties his shoe.','صديقان على درج المدرسة، يربط أحدهما حذاءه وينتظره الآخر.']],
 [112,1,
 ['Too many stars to count','نجوم لا تُحصى'],
 ['What does the first ayah of Al-Ikhlas tell us?','ماذا تعلّمنا الآية الأولى من سورة الإخلاص؟'],
 ['Allah is One.','الله أحد.'],['The stars are too many to count.','النجوم كثيرة لا نحصيها.'],
 ['The sky gave Noor a question. The ayah gives us a clear answer about Allah. He is One.','دفعت السماء نوراً إلى السؤال. وفي الآية جواب واضح عن الله، فهو أحد.'],
 ['Which Arabic word in the ayah means One? Listen for “Ahad”.','أي كلمة في الآية تدلّ على وحدانية الله؟ استمع إلى كلمة «أحد».'],
 ['Noor counted the stars from the terrace. “Twenty, twenty-one… Oh! I counted one star twice!” Baba smiled. They both looked up.','عدّت نور النجوم من الشرفة «عشرون، إحدى وعشرون… أوه، عددتُ هذه مرتين!» ابتسم بابا ونظرا إلى السماء.'],
 ['“So many stars,” Noor said. “Who made them all?” Baba recited the first ayah of Al-Ikhlas. Noor listened. “Allah made them. Allah is One.”','قالت نور «ما أكثر النجوم! مَن خلقها كلّها؟» تلا بابا الآية الأولى من سورة الإخلاص. أنصتت نور ثم قالت «الله خلقها، والله أحد».'],
 ['Noor noticed many stars. Listen again for what the ayah says about Allah.','رأت نور نجوماً كثيرة. استمع من جديد إلى ما تقوله الآية عن الله.'],
 ['Noor and her father look at a sky full of stars.','نور وأبوها يتأمّلان السماء المرصّعة بالنجوم.']],
 [113,1,
 ['A light at dawn','نور الفجر'],
 ['Who did Hala turn to for protection in Al-Falaq?','بمَن استعاذت هالة عندما قرأت سورة الفلق؟'],
 ['Allah, the Lord of daybreak.','بالله ربّ الفلق.'],['The morning light.','بضوء الصباح.'],
 ['Daybreak is the first light of morning. The ayah teaches us to seek protection from Allah, the Lord of daybreak.','الفلق هو الصبح. تعلّمنا الآية أن نستعيذ بالله ربّ الفلق ونطلب حمايته.'],
 ['What helped Hala share her fear with her mother? What did they recite?','كيف عبّرت هالة لأمها عن خوفها؟ وماذا قرأتا معاً؟'],
 ['Tap, tap, BOOM! Thunder woke Hala before sunrise. “Mama, I’m scared.” Mama came over and held her close.','طق، طق، دَوِيّ! أيقظ الرعد هالة قبل الشروق. قالت «ماما، أنا خائفة». اقتربت أمّها وضمّتها.'],
 ['A ribbon of light appeared between the clouds. “That’s daybreak,” Mama said. Together they recited Al-Falaq, asking Allah to protect them as the rain fell.','ظهر خيط من النور بين الغيوم. قالت أمّها «هذا هو الفلق، أول نور الصبح». قرأتا سورة الفلق معاً وطلبتا من الله الحماية والمطر يهطل.'],
 ['The light showed them it was morning. Who is the Lord of daybreak?','دلّهما الضوء على قدوم الصباح. مَن هو ربّ الفلق؟'],
 ['Hala sits beside her mother at a rain-speckled window at dawn.','هالة بجانب أمّها عند نافذة عليها قطرات المطر وقت الفجر.']],
 [114,1,
 ['Before the next goal','قبل الهدف التالي'],
 ['Which part of Karim’s story shows him seeking refuge?','في أيّ جزء من القصّة استعاذ كريم بالله؟'],
 ['He asked Allah to protect him.','طلب من الله أن يحميه.'],['He hugged the ball.','ضمّ الكرة إلى صدره.'],
 ['Seeking refuge means turning to Allah for protection. Karim did this before choosing his next words.','الاستعاذة هي اللجوء إلى الله وطلب حمايته. فعل كريم ذلك قبل أن يختار كلماته.'],
 ['Who is the Lord of humankind? When would you turn to Him for protection?','من هو ربّ الناس؟ متى تلجأ إليه وتطلب حمايته؟'],
 ['Karim missed the goal. Someone laughed. He hugged the ball while an unkind reply came to mind.','أخطأ كريم المرمى، فضحك أحدهم. ضمّ الكرة إلى صدره وخطر بباله ردّ جارح.'],
 ['Karim remembered the opening of An-Nas. He quietly asked Allah for protection. Then he rolled the ball back. “Let’s play another round.”','تذكّر كريم بداية سورة الناس، واستعاذ بالله بهدوء. ثم أعاد الكرة وقال «لنلعب جولة أخرى».'],
 ['Holding the ball gave him a moment. Whose protection did he ask for?','منحه حمل الكرة لحظة للتفكير. ممّن طلب الحماية؟'],
 ['Karim pauses with the ball on the football pitch.','كريم يتوقّف لحظة ويحمل الكرة في الملعب.']],
 [1,2,
 ['The first strawberry','أول حبّة فراولة'],
 ['Which of Salma’s words express the praise in this ayah?','أيّ كلمات قالتها سلمى تعبّر عن الحمد في الآية؟'],
 ['“Alhamdulillah!”','«الحمد لله!»'],['“Thank you, Grandma.”','«شكراً يا جدّتي».'],
 ['Salma thanked Grandma for helping. When she said Alhamdulillah, she praised Allah, the Lord of all worlds.','شكرت سلمى جدّتها على مساعدتها، وحمدت الله ربّ العالمين بقولها «الحمد لله».'],
 ['Name a blessing you noticed today. What would you say to praise Allah for it?','اذكر نعمة لاحظتها اليوم. كيف تحمد الله عليها؟'],
 ['Every morning Salma and Grandma watered a tiny plant. Today, under one green leaf, Salma found the first red strawberry.','كلّ صباح كانت سلمى وجدّتها تسقيان نبتة صغيرة. واليوم وجدت سلمى تحت ورقة خضراء أول حبّة فراولة حمراء.'],
 ['“Thank you, Grandma, for helping me grow it.” Salma picked the berry. “Alhamdulillah!” she said, praising Allah for the sweet fruit. Then she shared it with Grandma.','قالت «شكراً يا جدّتي لأنّك ساعدتني على زراعتها». قطفت سلمى الحبّة وقالت «الحمد لله!» حمدت الله على الثمرة الحلوة، ثمّ اقتسمتها مع جدّتها.'],
 ['Both are kind things to say. Which words praise Allah?','الكلمتان جميلتان. بأيّهما حمدت سلمى الله؟'],
 ['Salma holds a ripe red strawberry on a sunny balcony.','سلمى تحمل حبّة فراولة حمراء على شرفة مشمسة.']],
 [94,6,
 ['A boat from one sheet','قارب من ورقة'],
 ['Where did Rami find ease while the fold was still difficult?','أين وجد رامي اليسر مع صعوبة طيّ الورقة؟'],
 ['His sister showed him one fold at a time.','أرته أخته طريقة الطيّ خطوة خطوة.'],['The corners kept slipping apart.','ظلّت زوايا الورقة تفلت منه.'],
 ['The fold was still tricky. Rami found ease in a small step he understood. This is one way to think about the ayah.','بقي الطيّ صعباً، لكنّ رامي وجد يسراً في خطوة صغيرة فهمها. هذا مثال يساعدنا على التأمّل في الآية.'],
 ['Listen to ayahs 5 and 6 together. What message do you hear twice?','استمع إلى الآيتين الخامسة والسادسة معاً. ما المعنى الذي تكرّر؟'],
 ['Rami wanted to fold a boat. The corners of his orange paper kept slipping apart. He had only one sheet left.','أراد رامي صنع قارب. كانت زوايا ورقته البرتقالية تفلت منه. لم تبقَ لديه إلا ورقة واحدة.'],
 ['His sister sat beside him. “One fold at a time.” She showed him the first fold. He tried the next. When he pulled the sides apart, a little boat opened in his hands.','جلست أخته بجانبه وقالت «طيّة واحدة في كلّ مرة». أرته الطيّة الأولى وجرّب الثانية بنفسه. وحين باعد بين الجانبين، انفتح بين يديه قارب صغير.'],
 ['Slipping paper was the difficulty. What made the next step easier?','كانت صعوبة رامي في تثبيت الورقة. ما الذي سهّل عليه الخطوة التالية؟'],
 ['Rami and his sister make an orange paper boat at a table.','رامي وأخته يصنعان قارباً برتقالياً من الورق.']],
 [103,3,
 ['One coin too many','قطعة نقدية زائدة'],
 ['Which action shows the truthfulness praised in Al-Asr?','أيّ عمل من القصّة يعبّر عن التمسّك بالحقّ في سورة العصر؟'],
 ['Yusuf told the grocer about the extra coin.','أخبر يوسف البائع بالقطعة الزائدة.'],['Yusuf counted the lemons in the bag.','عدّ يوسف الليمونات في الكيس.'],
 ['Al-Asr speaks of encouraging one another to follow the truth. Yusuf spoke up, and the grocer encouraged him to keep doing so.','تذكر سورة العصر التواصي بالحقّ. قال يوسف الحقيقة وشجّعه البائع على الاستمرار في قول الحقّ.'],
 ['What words from the grocer encouraged Yusuf? How would you encourage a friend to tell the truth?','بأيّ كلمات شجّع البائع يوسف؟ كيف تشجّع صديقاً على قول الحقيقة؟'],
 ['At the market, Yusuf counted three lemons. He expected two coins in change. One, two… three? He looked into his palm again.','في السوق، عدّ يوسف ثلاث ليمونات. كان ينتظر قطعتين نقديتين من الباقي. واحدة، اثنتان... ثلاث؟ نظر إلى كفّه من جديد.'],
 ['He turned back. “You gave me one extra.” The grocer took the coin and smiled. “Thank you for telling me the truth, Yusuf. Always speak the truth.”','عاد إلى البائع وقال «أعطيتني قطعة زائدة». أخذ البائع القطعة وابتسم «شكراً لأنّك قلت الحقيقة يا يوسف. داوم على الصدق».'],
 ['Counting helped him notice something. What did he tell the grocer?','ساعده العدّ على ملاحظة الخطأ. ماذا قال للبائع؟'],
 ['Yusuf returns a coin at a market stall full of lemons.','يعيد يوسف قطعة نقدية إلى بائع الليمون في السوق.']]
];
const companionMeanings={
 '1:5':['We worship Allah alone and ask Him for help.','نعبد الله وحده ونستعين به.'],
 '94:5':['With hardship comes ease.','مع الشدّة يأتي اليسر.'],
 '103:3':['People who believe and do good remind each other to follow the truth and be patient.','يؤمنون ويعملون الخير، ويُذكّر بعضهم بعضاً بالحقّ والصبر.'],
 '112:1':['Allah is One.','الله واحد لا شريك له.'],
 '113:1':['I turn to Allah, the Lord of daybreak, for protection.','ألجأ إلى الله ربّ الصبح وأطلب حمايته.'],
 '114:1':['I turn to Allah, the Lord of all people, for protection.','ألجأ إلى الله ربّ الناس وأطلب حمايته.'],
 '1:2':['All praise belongs to Allah, the Lord of all worlds.','نحمد الله ربّ العالمين على نعمه.'],
 '94:6':['Even in a difficult time, there is ease.','إنّ مع الشدّة يسراً.']
};

// Parallel read-together editions for early readers. Each keeps the same ayah.
const earlyStories=[
 [
 ['Lina stood at the microphone. Her knees shook.','وقفت لينا أمام الميكروفون. ارتجفت ركبتاها.'],
 ['She remembered Al-Fatihah. “O Allah, help me,” she whispered. She took a breath and began to recite.','تذكّرت الفاتحة. همست «يا ربّ، أعنّي». أخذت نفساً وبدأت التلاوة.'],
 ['How did Lina ask Allah for help?','كيف طلبت لينا العون من الله؟'],
 ['She said, “O Allah, help me.”','قالت «يا ربّ، أعنّي».'],['She took a breath.','أخذت نفساً.']
 ],
 [
 ['Omar tried to ride his bike. It wobbled!','حاول عمر ركوب درّاجته. تمايلت الدرّاجة!'],
 ['Baba held the seat. Now Omar rode past a leaf. “Let’s try again!”','أمسك بابا بالمقعد. تجاوز عمر ورقة على الطريق. «لنجرّب من جديد!»'],
 ['What made riding easier?','ما الذي سهّل على عمر ركوب الدرّاجة؟'],
 ['Baba held the seat.','أمسك بابا بالمقعد.'],['The bike wobbled.','تمايلت الدرّاجة.']
 ],
 [
 ['“The bell is ringing!” said Sami. Ziad was still tying his shoe.','قال سامي «الجرس يرنّ!» وكان زياد يربط حذاءه.'],
 ['“Take your time. I’ll wait,” Sami said. They went in together.','قال سامي «خذ وقتك، سأنتظرك». ثم دخلا معاً.'],
 ['Which words show patience?','أيّ كلمات تدلّ على الصبر؟'],
 ['“I’ll wait.”','«سأنتظرك».'],['“The bell is ringing!”','«الجرس يرنّ!»']
 ],
 [
 ['Noor tried to count the stars. “There are so many!”','حاولت نور أن تعدّ النجوم. «ما أكثرها!»'],
 ['Baba read the first ayah of Al-Ikhlas. “Allah is One,” Noor said.','قرأ بابا أول آية من سورة الإخلاص. قالت نور «الله أحد».'],
 ['What did Noor learn from the ayah?','ماذا تعلّمت نور من الآية؟'],
 ['Allah is One.','الله أحد.'],['There are many stars.','النجوم كثيرة.']
 ],
 [
 ['Hala heard thunder. “I’m scared, Mama.” Mama held her close.','سمعت هالة الرعد. «أنا خائفة يا ماما». ضمّتها أمّها.'],
 ['The sun began to rise. They read Al-Falaq and asked Allah to protect them.','طلع الصبح. قرأتا سورة الفلق وطلبتا من الله أن يحميهما.'],
 ['Who did Hala ask to protect her?','ممّن طلبت هالة أن يحميها؟'],
 ['Allah.','من الله.'],['The morning light.','من ضوء الصباح.']
 ],
 [
 ['Karim missed the goal. Someone laughed. He hugged the ball.','أخطأ كريم المرمى. ضحك أحدهم. ضمّ كريم الكرة.'],
 ['He remembered An-Nas. He asked Allah to protect him. “Let’s play again!”','تذكّر سورة الناس. طلب من الله أن يحميه. «لنلعب مجدّداً!»'],
 ['What did Karim ask Allah for?','ماذا طلب كريم من الله؟'],
 ['Protection.','الحماية.'],['Another ball.','كرة أخرى.']
 ],
 [
 ['Salma found a red strawberry. “Thank you, Grandma, for helping me!”','وجدت سلمى حبّة فراولة حمراء. «شكراً يا جدّتي على مساعدتي!»'],
 ['“Alhamdulillah!” Salma said. She shared the berry with Grandma.','قالت سلمى «الحمد لله!» واقتسمت الحبّة مع جدّتها.'],
 ['How did Salma praise Allah?','كيف حمدت سلمى الله؟'],
 ['“Alhamdulillah!”','«الحمد لله!»'],['“Thank you, Grandma!”','«شكراً يا جدّتي!»']
 ],
 [
 ['Rami tried to make a boat. His paper kept slipping.','حاول رامي صنع قارب. كانت الورقة تفلت منه.'],
 ['His sister showed him one fold. He tried the next. “My boat!”','أرته أخته الطيّة الأولى. جرّب الثانية. «هذا قاربي!»'],
 ['What made the boat easier to fold?','ما الذي سهّل على رامي طيّ الورقة؟'],
 ['One fold at a time.','طيّة واحدة في كلّ مرة.'],['The paper slipping.','انزلاق الورقة.']
 ],
 [
 ['Yusuf bought three lemons. He got one coin too many.','اشترى يوسف ثلاث ليمونات. أعطاه البائع قطعة نقدية زائدة.'],
 ['“This coin is yours,” Yusuf said. “Thank you for telling me the truth,” said the grocer.','قال يوسف «هذه القطعة لك». قال البائع «شكراً لأنّك قلت الحقيقة».'],
 ['How did Yusuf tell the truth?','كيف قال يوسف الحقيقة؟'],
 ['He told the grocer about the coin.','أخبر البائع عن القطعة.'],['He counted the lemons.','عدّ الليمونات.']
 ]
];
function storyForAge(index,age){
 const data=kidStories[index];if(age!=='together')return data;
 const [opening,ending,question,answer,alternative]=earlyStories[index];
 const story=data.slice();story.splice(3,3,question,answer,alternative);story.splice(8,2,opening,ending);
 return story;
}
