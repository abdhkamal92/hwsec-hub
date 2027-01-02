الـ backside power والـ chiplets والـ dies اللي فوق بعض بيغيروا المهاجم يقدر يوصل لإيه. هنا هنقسم التأثيرات لأحسن وأسوأ وجديد، وهنفرّق بين اللي اتقاس واللي متوقع بس.

## الكهربا من ورا
في الـ chip التقليدي، الإشارات والـ supply بيشتركوا في الـ metal اللي فوق الـ transistors، والضهر silicon مكشوف. الـ failure analysis بيستغل ده: نحّف الـ silicon، وبص على الـ transistors بـ infrared عند 1.1 لـ 1.3 µm.

مع الـ backside power delivery، الـ supply metal بيغطي الضهر. الـ 18A بتاع Intel مع PowerVia دخل الإنتاج، و TSMC أعلنت نسختها لعملية A16، والـ volume production متوقع في 2027.

| الهجوم | التأثير |
| Optical probing و laser faults من الضهر | أصعب، الـ metal في السكة |
| Probing للوش | متلزق فيه carrier wafer، يعني صعب كمان |
| تعديل بـ FIB من الضهر | لازم يعدي من الـ supply metal، بس الإشارات في الناحية دي ممكن تبقى أقرب |
| Side channel عن طريق الـ supply | الـ grid مقاومته أقل، يعني إشارة أصغر، بس نضيفة |

أول سطر ده تأثير جانبي مش security feature. ممكن تتفتح فتحات في الـ power metal، والأبحاث في الموضوع ده لسه جديدة. ما تحطهاش في security target كأنها حماية.

## الـ package ليه كذا صاحب
package فيه chiplets معناه dies من كذا مورد، و links كانت زمان جوه chip واحد. أربع أسئلة:

1. **مين موجود؟** هل كل die بيثبت هويته في البداية؟ chiplet متبدل شكله واحد على الـ X-ray.
2. **مين بيسمع؟** الـ links بين الـ dies بتمشي على الطرف أو خلال الـ interposer. هل الـ data متشفرة وعليها authentication، ولا إنت واثق في الـ package؟
3. **مين بيبدأ الأول؟** die واحد محتاج الـ root of trust. والباقي بيتقاس قبل ما ياخد صلاحية.
4. **مين اختبر إيه؟** الـ test access للـ stack بيعدي حدود الموردين. port مقفول على die مالوش قيمة لو الجار يقدر يشغّله.

إجابة سؤال 2 ليها تمن. الـ counter mode مع authentication بيزود كام nanosecond، والـ raw link الـ latency بتاعه كله كام واحدة بس. قرر لكل link لوحده: الـ coherent memory traffic محتاجها، والـ clock enable لأ.

## الـ Dies فوق بعض
في الـ 3D stack، الـ die اللي فوق بيشارك الحرارة والـ supply مع اللي تحت. فيه نتيجتين معقولين واتثبت جزء منهم. حرارة die بتتقاس بـ sensors في التاني، وده channel بطيء. وتيار الـ die اللي تحت في الـ TSVs بيبان كـ noise في اللي فوق. ومن ناحية إيجابية، الـ die اللي في النص صعب يتعمله probe من غير ما تكسر التوصيلات.

الـ Face-to-face hybrid bonding بيحط آلاف التوصيلات على pitch كام micrometre بين الـ dies. الـ probe مالوش وصول هناك من غير ما يفصل الـ stack.

## بصمة للـ package
الـ interposer فيه آلاف الأسلاك، الـ delay بتاعهم بيختلف مع التصنيع. قياسهم بيدي بصمة لـ*التجميعة*. لو حد بدّل die أو فتح الـ package، بتتغير. ده PUF بيغطي system مش die. والمشاكل المفتوحة معروفة من درس 7.3: الـ drift مع الحرارة والـ ageing، والـ mechanical stress بعد الـ soldering، اللي بيزحزح كل حاجة مرة واحدة.

> الهندسة الجديدة بتنقل مكان الهجوم. مش بتشيله. ارسم الـ cross-section الجديد، وعلّم على كل layer مين يقدر يوصلها.

## Exercise
منتج فيه processor die بتاعك، و I/O chiplet مشتري، و stacked memory.

1. قول لكل واحد من التلاتة أقرب threat ليه.
2. الـ link للـ I/O chiplet سرعته 64 GB/s. والـ AES-GCM core بيعالج 16 bytes كل cycle على 1 GHz. محتاج كام core؟
3. أنهي die يشيل الـ root of trust، وليه مش الـ I/O chiplet مع إنه أول واحد بياخد كهربا؟

## Solution
1. الـ Processor: هجمات على الـ keys، و side channels. الـ I/O chiplet: قطعة متلاعب فيها أو متبدلة، لأنك مش متحكم في تصميمها. الـ Memory: قراية المحتوى وعمل replay ليه.
2. الحسبة 64/16 = 4 cores لكل اتجاه.
3. الـ processor die بتاعك. الـ root of trust لازم يبقى في الجزء اللي إنت متحكم أكتر في تصميمه وفي الـ supply chain بتاعته. وترتيب الـ power-up ممكن يتغير بالتصميم: سيب الـ dies التانية في reset لحد ما الـ root of trust يراجعهم.
