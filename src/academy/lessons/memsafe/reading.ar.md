عيلتين من الـ bugs مسؤولين عن نسبة كبيرة من الاختراقات في خمسين سنة: memory errors و injection. هنا هنبص عليهم بدقة أكتر، وهنشوف كل hardware defence بيضمن إيه وما بيضمنش إيه.

## يعني إيه memory error
الـ pointer في C عنوان من غير شهادة ميلاد. اللغة بتقول إن الـ object ليه حدود وعمر، والماكينة ما بتحتفظش بولا واحد منهم. يبقى فيه عيلتين.

- **Spatial errors**: وصول بره الحدود. overflow، أو over-read، أو index غلط.
- **Temporal errors**: وصول بره العمر. use after free، أو double free، أو pointer على stack frame خلاص رجع.

الـ error بيتحول لـ exploit عن طريق *primitives*. المهاجم بيكسب الأول قدرة صغيرة، زي إنه يكتب 8 bytes يختارهم عند relative offset. بيكبّرها لحد ما تبقى arbitrary read و write، وفي الآخر سيطرة: return address اتغير، أو function pointer، أو ببساطة variable اتغير زي `is_admin`. النوع الأخير اسمه data-only attack، وبيعدي من كل دفاع بيراقب الـ control flow بس.

## سلم الدفاعات
| الدفاع | بيوقف إيه | بيتلف عليه إزاي |
| Stack canary | linear overflow لحد الـ return address | سرّب الـ canary، أو اكتب بعده بـ index |
| No-execute pages | تشغيل data محقونة كأنها كود | استخدم كود موجود أصلًا (ROP) |
| ASLR | معرفة الكود ده فين | pointer واحد متسرب |
| Shadow stack | تغيير الـ return addresses | forward calls، و data-only attacks |
| Landing pads (BTI, IBT) | القفز لنص الكود | القفز لمداخل تانية سليمة |
| Memory tagging | overflows كتير و use after free | خمّن tag من 4-bit: فرصة 1 من 16 |
| CHERI capabilities | الـ spatial errors بالكامل، والـ temporal مع revocation | أخطاء المنطق فاضلة |

كل سطر بيشيل تقنية، مش بيشيل الـ bug. والأرقام مهمة وإنت بتحكم عليهم. الـ memory tag اللي 4-bit بيوقف المحاولة باحتمال 15/16. ده ممتاز لـ *اكتشاف* حملة على مليون موبايل، وضعيف قدام مهاجم واحد يقدر يجرب كتير على service بتقوم تاني كل مرة.

الـ ASLR يستاهل نفس الحسبة. مع 28 bits عشوائية، التخمين الأعمى مالوش أمل على process بتقع وبتبعت إنذار. لكن لو الـ service بتعمل fork وكل child عنده *نفس* الـ layout و*نفس* الـ canary، المهاجم يقدر يعرف الـ canary اللي طوله 8-byte بـ byte ورا byte، في 8 × 256 = 2048 محاولة بالكتير بدل 2^{64}.

## ليه العلاج الجذري بيشتغل
الـ Rust بتراجع الحدود وقت التشغيل، والأعمار وقت الـ compile، عن طريق الـ ownership: كل قيمة ليها owner واحد، والـ references ما تقدرش تعيش أكتر منه. الكود المتعلّم عليه `unsafe` هو المكان اللي بني آدم بياخد فيه مسؤولية الإثبات، فالمراجعة تقدر تركز هناك.

أرقام Google المنشورة عن Android لافتة لأن الكود القديم *ما اتكتبش من جديد*. الـ memory safety bugs نزلت من 76 % من ثغرات Android في 2019 لأقل من 20 % في 2025، والسبب الأساسي إن الكود *الجديد* انتقل للغات آمنة. التفسير إن الثغرات ليها half-life: الكود القديم اتفتّش سنين، والكود الجديد هو اللي فيه أغلب الـ bugs. لفريق وقته محدود دي أولوية واضحة: غيّر اللي بتكتبه من النهارده، واعزل الباقي.

## الـ Injection مشكلة parsing
في `"... WHERE name = '" + input + "'"`، الـ database بتستلم string واحد ولازم تخمّن الـ command بيخلص فين والـ data بتبدأ فين. علامة التنصيص اللي المهاجم بيبعتها بتحرك الحد ده. الـ prepared statement بيبعت الـ command الأول، فالشكل بتاعه ثابت *قبل* ما أي data توصل. ومفيش حرف في الـ data يقدر يغيره.

نفس التركيبة بتظهر في أماكن كتير: shell commands، وصفحات HTML (الـ XSS)، و LDAP، و log viewers، والـ format strings في C. والعلاج شكله واحد دايمًا: قنوات منفصلة، أو encoder مظبوط للسياق ده بالذات. قوايم الحروف الممنوعة بتفشل لأن المهاجم يعرف encodings أكتر منك.

> الـ memory errors بتلخبط *الـ data مع العناوين*. والـ injection بيلخبط *الـ data مع الأوامر*. في الاتنين، الـ input اتسمح له يغير تركيب البرنامج.

## الـ Heartbleed بالظبط
الـ request كان فيه payload و field منفصل للطول. الـ server كان بيحجز رد، وينسخ `length` bytes من الـ request buffer، وعمره ما قارن `length` بعدد الـ bytes اللي وصلت فعلًا. كل request كان بيرجّع لحد 64 KB من الـ heap اللي جنبه. ما كانش بيسيب أثر في الـ logs العادية، و private keys اتطلّعت في تجارب علنية. الـ canaries والـ no-execute والـ shadow stacks ما بينفعوش هنا، لأن مفيش حاجة اتكتب فوقها. الـ bounds checking كان هينهي الموضوع.

## نفس الـ bugs في الـ RTL
register file العنوان بتاعه أعرض من عمقه، و FIFO الـ write pointer بتاعه ممكن يعدي الـ read pointer، و DMA length اتراجع في unit واتستخدم في unit تانية: دي spatial errors في الـ silicon. و buffer اتنقل لـ security domain تاني من غير ما يتمسح ده use after free. assertion زي "write enable implies not full" تمنها سطر واحد، والـ formal tools تقدر تثبتها لكل input (درس 9.3).

## Exercise
function فيها `char name[16]`، وبعدها boolean اسمه `is_admin`، وبعده canary، وبعده الـ return address. وبتنسخ الـ input من غير حد.

1. المهاجم عايز صلاحيات administrator ومش عايز البرنامج يقع. يبعت كام byte، وهل الـ canary هياخد باله؟
2. أنهي دفاعات في الجدول كانت هتوقف ده؟

## Solution
1. **17 bytes**: 16 يملوا الـ name، و byte واحد مش صفر بينزل في `is_admin`. الـ canary قاعد بعده وما اتلمسش، فما حدش بياخد باله. ده data-only attack.
2. الـ no-execute والـ ASLR والـ shadow stack والـ landing pads ما ينطبقوش: مفيش عنوان كود اتغير. الـ memory tagging بيشتغل على حبيبات 16 bytes، وغالبًا مش هيفصل variables جوه نفس الـ frame إلا لو الـ compiler حط tag لكل واحد. اللي بيوقفه هو bounds checking: لغة آمنة، أو CHERI capability بحدود `name`، أو ببساطة copy ليه حد. والـ compilers كمان بتنقل الـ arrays جنب الـ canary، فوق الـ scalars، وده بيشيل الـ layout ده بالذات.
