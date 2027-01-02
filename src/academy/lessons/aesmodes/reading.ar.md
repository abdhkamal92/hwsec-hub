الفيديو ورّا الـ ECB وهو بيسرّب صورة، والـ CTR وهو بيقع لما nonce يتكرر. هنا بنضيف الحساب: الـ nonce لازم يبقى طوله قد إيه، والـ GCM tag هو إيه فعلًا، وتختار حجم الـ hardware إزاي.

## الـ block cipher هو keyed permutation
الـ AES بـ key ثابت بياخد 128-bit block ويطلّع 128-bit block، واحد لواحد. وده كل اللي بيعمله. الـ *mode* هو اللي بيحول الـ permutation الصغيرة دي لحاجة بتحمي رسايل بأي طول. إثباتات الأمان بتقول: لو الـ AES شكله زي random permutation وقواعد الـ mode محترمة، يبقى الكل آمن لحد كمية data معينة. الفشل العملي تقريبًا دايمًا بيكسر *القواعد*، مش الـ AES.

| Mode | بيخبي التكرار | بيكتشف التغيير | Parallel | بيقع لما |
| ECB | لأ | لأ | آه | دايمًا، مع data متكررة |
| CBC | آه | لأ | في فك التشفير بس | الـ IV ممكن يتوقع، أو أخطاء الـ padding باينة |
| CTR | آه | لأ | آه | counter block يتكرر |
| GCM | آه | آه | آه | nonce يتكرر، أو الـ tags متقصرة |
| XTS | آه، إلا مع الوقت في نفس المكان | لأ | آه | تبقى محتاج integrity |
| GCM-SIV | آه | آه | آه، على مرتين | لو nonce اتكرر بيكشف بس الرسايل المتساوية |

## جوه round واحدة
الـ SubBytes هي الخطوة الوحيدة الـ non-linear: inversion في GF(2^{8}) وبعدها affine map. الـ ShiftRows والـ MixColumns بينشروا التغيير، وبعد round-ين كل output byte معتمد على كل input byte. والـ AddRoundKey بتدخّل الـ key. الـ AES-128 فيه 10 rounds، والـ AES-256 فيه 14.

بالنسبة للمصمم، الـ S-box هي القرار الأساسي. الـ look-up table سريعة وكبيرة. والـ tower-field implementation (بتاعت Canright هي الكلاسيكية) محتاجة تقريبًا من 200 لـ 250 gate equivalents لكل S-box (أصغر circuits معروفة فيها حوالي 115 logic gate، والـ XOR بيتحسب أكتر من gate equivalent واحد)، وهي نقطة البداية الطبيعية للـ masking.

| Architecture | عدد الـ S-boxes | Cycles لكل block | الاستخدام المعتاد |
| Byte-serial | 1 | حوالي 160 لـ 230 | RFID، و sensors صغيرة جدًا |
| 32-bit column | 4، زائد 4 للـ key | حوالي 44 لـ 54 | microcontrollers |
| Full round | 16، زائد 4 | 11 | SoC engines |
| Unrolled pipeline | 160 وأكتر | نتيجة كل 1 cycle | networking, memory encryption |

الـ side channels بتتغير مع نفس الاختيار. في الـ byte-serial core بتشتغل S-box واحدة في المرة، فالإشارة لكل byte نضيفة. وفي الـ full-round core، فيه 15 byte تانيين بيضيفوا *algorithmic noise*، وده بيكلف المهاجم traces أكتر بس مش حماية.

## الـ GCM بيضيف إيه
الـ GCM بيشغّل CTR للسرية و polynomial للـ integrity. بيحسب `H = AES_K(0)`، وبعدها بيتعامل مع الـ associated data وblocks الـ ciphertext كأنهم معاملات polynomial متقيّم عند H في GF(2^{128}). والنتيجة بيتعمل لها XOR مع تشفير أول counter block، وده هو الـ tag.

ده بيفسر إيه اللي بيحصل لما nonce يتكرر. الـ tag-ين تحت نفس الـ nonce شايلين *نفس* الـ mask. اعمل XOR للـ tag-ين والـ mask بيروح، وبيفضل معادلة polynomial في H بس. لما تحل جذورها بيطلع كام مرشح لـ H، ومع H المهاجم يقدر يزوّر رسايل تحت الـ key ده. يعني تكرار واحد بيكلفك سرية رسالتين *و* الـ integrity بتاعت الـ key.

## الـ key الواحد يعيش قد إيه؟
مع nonces طولها 96-bit فيه نظامين آمنين.

- **Deterministic**: counter، ما بيتكررش طول ما هو ما بيرجعش لورا. لحد 2^{32} blocks ناقص 2 لكل رسالة.
- **Random**: التصادم بيبقى محتمل حسب الـ birthday bound. الـ NIST بيحدد الـ random 96-bit nonces بـ 2^{32} رسالة لكل key، وده بيخلي احتمال التصادم حوالي 2^{−33}. التقدير هو n^{2}/2^{97} مع n = 2^{32}.

جهاز بيبعت رسالة كل ثانية بيوصل لـ 2^{32} في 136 سنة، فالـ random nonces هناك تمام، بشرط إن الـ generator كويس *بعد الـ reset على طول*. ولو مش قادر تثق لا في counter ولا في generator، استخدم misuse-resistant mode زي AES-GCM-SIV.

> اكتب قاعدة الـ nonce جنب الـ key في الـ specification: مين بيولّده، ومتخزن فين، وإيه اللي بيحصل لما الكهربا تقطع، ولما snapshot يرجع لورا، ولما وحدتين يشتركوا في الـ key.

## ما تطلّعش حاجة قبل ما الـ tag يتراجع
الـ streaming receiver بيبقى نفسه يستخدم الـ data المفكوكة أول ما توصل. لحد ما الـ tag يتراجع، الـ bytes دي ممكن تكون بتاعت Mallory. احتفظ بالرسالة في buffer، أو قطّعها chunks، كل واحدة ليها tag وترتيبها مكتوب في الـ associated data، ومعاهم علامة على آخر chunk عشان القص من الآخر يتكشف.

## الأجهزة الصغيرة: Ascon
الـ NIST SP 800-232، المنشور في أغسطس 2025، بيعمل standard لـ Ascon للأجهزة المحدودة: AEAD و hash و extendable output functions، كلهم على permutation واحدة حجمها 320-bit. الـ S-box بتاعته 5 bits بس والـ algebraic degree بتاعها قليل، فالنسخ الـ masked أرخص من masked AES. و permutation واحدة لكل الشغلانات كمان بتوفر area.

## Exercise
memory encryption engine بيستخدم AES-CTR. الـ counter block معمول من الـ physical address بس، عشان ما يحتاجش يخزن counters.

1. مهاجم بيسجل الـ bus وشاف ciphertext-ين مختلفين C_{1} و C_{2} اتكتبوا في *نفس* العنوان في وقتين مختلفين. هيعرف إيه؟
2. الـ XTS برضه ما عندوش counter. نفس المهاجم هيعرف إيه هناك؟
3. إيه اللي لازم يتخزن عشان الاتنين يتصلحوا، وبيكلف قد إيه؟

## Solution
1. الـ key stream معتمد على العنوان بس، فـ C_{1} ⊕ C_{2} = P_{1} ⊕ P_{2}. الـ key stream بيروح. ولو قيمة منهم معروفة، مثلًا أصفار بعد الـ initialisation، التانية بتتقري على طول. ده اسمه two-time pad.
2. الـ XTS عبارة عن permutation لكل عنوان، فالـ plaintexts المختلفة بتدي ciphertexts مالهمش علاقة ببعض. بس الـ plaintexts *المتساوية* في نفس العنوان بتدي ciphertexts متساوية. المهاجم بيشوف إمتى قيمة رجعت، وده كان كفاية لـ ciphertext side-channel attacks على الـ encrypted virtual machines.
3. version counter لكل memory line وما يتكررش أبدًا، ومعاه MAC لكل line، ومعاهم حماية للـ counters من الـ replay (شجرة الجذر بتاعها على الـ chip). مع counter طوله 56-bit و MAC طوله 56-bit لكل 64-byte line، ده 14 bytes لكل 64، يعني حوالي **22 %** من الـ memory قبل التحسين، ومعاه traffic زيادة. التمن ده هو السبب إن تصميمات الـ memory الكبيرة شالت الـ replay protection، والسبب إن درس 13.4 موجود.
