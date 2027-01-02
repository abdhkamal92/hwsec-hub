الفيديو قال إن الـ chip هو المكان اللي الـ cryptography القوية غالبًا بتقع فيه. هنا هنخلي الكلام ده دقيق: كلمة "trust" معناها إيه بين الـ layers، وليه طرق الـ reliability ما بتنفعش هنا زي ما هي، والغلطة في الـ silicon بتكلف قد إيه.

## الـ Trust ليها اتجاه
في الـ security، الجزء يبقى *trusted* لما فشله يقدر يكسر الـ policy بتاعتك. دي جملة عن الاعتماد عليه، مش مدح فيه. ويبقى *trustworthy* لما يكون فيه دليل إنه يستاهل المكان ده. ارسم سهم من كل layer للحاجة اللي معتمدة عليها، وهتلاقي تقريبًا كل الأسهم بتنتهي في الـ silicon: الـ application معتمد على الـ kernel، والـ kernel على الـ page tables، والـ page tables على الـ memory management unit، وكله معتمد على الـ clock والـ supply والـ reset.

مجموعة كل حاجة إنت مضطر تثق فيها اسمها *trusted computing base*. وبيطلع منها قاعدتين. خليها صغيرة، لأن الدليل بيكلف مجهود على كل سطر وكل gate. ودوّر على الأعضاء المستخبيين: الـ test controller، والـ power management firmware، والـ debug bridge، والـ memory controller كلهم trusted سواء حد كتب ده أو ما كتبش.

## ليه أرقام الـ reliability بتضلل
هندسة الـ reliability بتضرب احتمالات أحداث عشوائية مستقلة في بعض. خد comparator نتيجته ممكن تتقلب بـ glitch.

- كـ random fault ممكن يحصل مرة كل 10^{9} ساعة. كرّره مرتين، وفشلين مستقلين في نفس اللحظة بقوا مستحيل عمليًا.
- كـ attack، الاحتمال بقى دالة في المجهود. المهاجم بيوجّه pulse *واحدة* بتغطي النسختين *الاتنين*، لأنهم جنب بعض، وعلى نفس الـ supply، وبيقلبوا على نفس الـ edge.

الـ redundancy بتشتري لك استقلال، والمهاجم الذكي بيشيل الاستقلال ده بالظبط. فـ triple-redundant circuit ممتازة ضد الـ cosmic rays ممكن ما تنفعش تقريبًا ضد supply glitch. الـ security redundancy محتاجة *diversity*: وقت مختلف، مكان مختلف، logic مختلف.

| | Reliability | Security |
| السبب | صدفة، تآكل | قصد |
| الأحداث | مستقلة | متختارة، متكررة، متجمعة |
| القياس | failure rate | التكلفة والمهارة المطلوبة |
| الاختبار | الظروف العادية والـ corners | ظروف بره الـ datasheet |
| النجاح | فشل نادر | مفيش طريق رخيص |

الـ functional safety والـ security بيتقابلوا في العربيات، وساعات بيختلفوا. الـ safety عايزة النظام يفضل شغال، والـ security ممكن تكون عايزاه يقف. الخلاف ده لازم يتحسم لكل function، وبالكتابة.

## قنوات في الاتجاهين
الـ chip بيبدّل مع العالم أكتر من اللي الـ pins بتوحي بيه. لبره بيطلع وقت، و supply current، و electromagnetic field، و photons من الـ transistors اللي بتقلب، وحرارة، وصوت. ولجوه بيدخل voltage، و clock، ودرجة حرارة، وضوء، و field.

لـ CMOS gate، الـ dynamic energy لكل transition حوالي `C·V^{2}/2`، زائد الـ short-circuit current. و register طوله 64-bit والـ bits بتاعته بتتغير مع secret بيسحب charge على قد عدد الـ bits اللي اتغيرت. مع 10 fF لكل bit عند 0.8 V، الـ bit الواحد بيكلف 3.2 fJ. شكله قليل. لكن لو أخدت متوسط 10,000 تكرار، الـ noise بيصغر 100 مرة، والفرق بيظهر. المهاجم بيدفع بـ *التكرار*، وعشان كده عدد الـ traces هو الوحدة الطبيعية للمقاومة.

## تمن الغلطة في الـ silicon
الـ software bug بيكلف patch. والغلطة في الـ silicon ليها أربع حلول، وكلهم وحشين.

1. **Microcode or firmware workaround**، لو كنت سايب hook. غالبًا بياخد من الأداء، زي ما حصل في حلول Spectre.
2. **تعطّل الـ feature**، بـ fuse أو بـ setting.
3. **Metal-only revision**، لو فيه spare gates في المكان المناسب. أسابيع وجزء من الـ mask set.
4. **Full revision**. الـ mask set الكامل في advanced node بيوصل لملايين الدولارات، ومعاه شهور.

ومفيش ولا واحد فيهم مضمون يوصل للـ chips اللي في السوق. وده السبب إنك تصرف بدري على *crypto agility* و *lifecycle control*: طريقة تلغي بيها key، أو تبدّل algorithm، أو تقفل port بعد الشحن.

## تاريخ قصير كدليل
- 1996: Kocher بينشر timing attacks على RSA و Diffie–Hellman.
- 1997: Boneh و DeMillo و Lipton بيورّوا إن computational fault واحد يقدر يحلل RSA modulus لعوامله.
- 1999: Kocher و Jaffe و Jun بينشروا differential power analysis.
- 2014: Kim وزمايله بينشروا Rowhammer.
- 2018: Spectre و Meltdown بيحولوا performance feature لتسريب.

شوف المشترك بينهم. في كل حالة الهجوم استخدم حاجة الـ datasheet ما ذكرتهاش: وقت، أو power، أو row جنبها، أو fault. وفي معظمهم الـ chip عمل بالظبط اللي الـ specification وعدت بيه، والسر ضاع برضه.

> الـ verification بتسأل: هل الـ chip بيعمل اللي الـ specification بتقوله؟ والـ security بتسأل: وبيعمل إيه *كمان*؟

## ده معناه إيه لـ layout engineer
الـ physical design هو اللي بيحدد حجم قنوات كتير: سلك الـ key بعيد قد إيه عن pad، وهل الأسلاك المتقابلة (complementary) معمول لها matching، وهل block حساس بيشترك في supply grid مع block حد يقدر يوصله، والـ decoupling قاعد فين، والـ shield wires ممكن يتلف حواليها ولا لأ. الـ DRC والـ LVS ساكتين عن كل ده. درس 11.3 و module 11 بيرجعوا للموضوع بالتفصيل.

## Exercise
safety controller من نوع lock-step بيشغّل two identical cores ويقارن الـ outputs بتاعتهم في كل cycle. زميلك بيقول: "ده بيحمينا كمان من الـ fault injection."

1. قول هجوم بيهزمه.
2. اقترح تغييرين يخلوا الـ redundancy مفيدة ضد مهاجم.

## Solution
1. supply glitch أو clock glitch واحد بيوصل للـ cores الاتنين في نفس الـ cycle، وممكن يعمل *نفس* النتيجة الغلط، فالمقارنة بتعدي. وفيه هدف تاني هو الـ comparator نفسه: نقطة laser واحدة على الـ output بتاعه، أو على الـ register اللي شايل الـ error flag.
2. اكسر التماثل في الوقت: شغّل الـ core التاني بعد الأول بكام cycle، عشان الـ pulse الواحدة تضرب instructions مختلفة. تصميمات lock-step كتير في العربيات بتأخر فعلًا كام cycle. واكسره في الـ logic: خلي core منهم يشتغل على data مقلوبة (complemented) أو بـ encoding مختلف. وبعدها احمي القرار نفسه: اعمل encode لـ "equal" كـ multi-bit pattern بدل سلك واحد، وراجعه أكتر من مرة، وخلي الوضع الافتراضي هو الفشل.
