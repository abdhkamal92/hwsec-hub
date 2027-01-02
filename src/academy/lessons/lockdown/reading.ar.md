هجمات module 5 بتخرج بره الـ operating range المكتوب. هنا هنصمم ضدها دفاع بطبقات، ومعاه أرقام للـ sensor والكود ورد الفعل.

## فكر بالطبقات
| الطبقة | السؤال | مثال |
| Prevent | هل الـ glitch يقدر يوصل للـ logic؟ | internal regulator, internal clock |
| Detect | هل بناخد بالنا منه؟ | voltage, clock and light sensors |
| Tolerate | هل fault واحد مالوش ضرر؟ | duplicated check, coded state |
| React | المحاولة بتكلف إيه؟ | امسح الـ keys، عِد، اقفل |

مفيش طبقة لوحدها كفاية. الـ detector ليه threshold، والمهاجم هيشتغل تحته بشوية.

## canary للـ timing
الـ canary نسخة من الـ critical path بـ delay زيادة. الـ output بتاعه بيتقارن بالقيمة المتوقعة في كل clock edge. لو الـ canary فشل، الـ path الحقيقي ممكن يبقى الدور عليه.

افترض clock period تساوي 2 ns، و critical path يساوي 1.6 ns، و canary يساوي 1.8 ns عند الـ nominal voltage. الـ canary بيفشل لما الـ delay يكبر بمعامل 2/1.8 = 1.11، والـ path الحقيقي بيفشل عند 2/1.6 = 1.25. المسافة بين 11 % و 25 % هي هامش الاكتشاف.

فيه حدّين. الأول إن الـ canary قاعد في مكان واحد، و EM pulse محلية ممكن تضرب في حتة تانية، فبنوزع كذا واحد. والتاني إن الـ false alarm عند العميل معناه منتج راجع. الـ canary لازم يفضل ساكت في أبطأ corner، وعند أقل supply مسموح، وبعد عشر سنين ageing.

## مراقبة الـ voltage والـ clock
الـ regulator اللي الـ bandwidth بتاعه 1 MHz ما بيشوفش pulse طولها 10 ns. الـ detector لازم يبقى أسرع من الـ regulation loop: comparator مع reference، أو flip-flop متصمم إنه يقلب الأول. وللـ clock، استخدم internal oscillator، أو قارن الـ external clock بواحد. ومحتاج حدود على الـ frequency وعلى طول كل phase لوحدها، لأن cycle واحدة قصيرة ما بتحركش المتوسط.

## كود بيعيش بعد skip واحد
```
status = FAIL;                      // 0x3CA5965A
status = verify();                  // OK = 0xC35A69A5
if (status == OK) {
    wait_random();
    if (verify() == OK) start();    // the only way to start
}
lock();
for (;;) ;                          // if lock() itself is skipped
```

- الوضع الافتراضي هو الرفض. assignment متفوّت بيسيب FAIL، وأي سكة ما عدّتش من المراجعتين بتنتهي عند `lock()`. أوعى تكتب `if (status != OK) lock(); start();`: لو الـ branch ده لوحده اتفوّت، الـ chip هيشتغل.
- الـ constants الاتنين مختلفين في الـ 32 bits كلهم. register عالق أو متصفّر مش بيطابق ولا واحد.
- المراجعة التانية بتيجي بعد random delay، فـ pulse تانية على مسافة ثابتة غالبًا مش هتصيب.

لو glitch متظبط كويس بينجح باحتمال p = 1 %، يبقى اتنين مستقلين بينجحوا باحتمال p^{2} = 0.01 %. وكلمة "مستقلين" هي اللي شايلة الحجة. مراجعتين متطابقين ورا بعض على طول ممكن الاتنين يقعوا قدام pulse واحدة طويلة.

في الـ state machine استخدم نفس الفكرة: اعمل encode للـ states بـ Hamming distance تلاتة على الأقل، وابعت كل code مش مستخدم للـ alarm state. الـ synthesis بيشيل الـ unreachable states افتراضيًا، فده محتاج setting صريح.

## رد الفعل هو اللي بيقرر
ظبط الـ glitch محتاج آلاف المحاولات على delays و widths مختلفة. لو كل إنذار بيزود counter في non-volatile memory، *قبل* ما العملية الحساسة تكمل، يبقى المهاجم بقى عنده ميزانية. وفيه ترتيب مهم: عِد الأول، وبعدها اتصرف. لو الجهاز عمل reset الأول، قطع الكهربا في اللحظة المناسبة بيهرب من العد.

> sensor من غير رد فعل يبقى log file. ورد فعل من غير persistent counter يبقى تأخير وبس.

## Exercise
glitch بينجح ضد check واحد باحتمال 1/2,000 لكل محاولة. والجهاز ممكن يتجرب عليه 10 مرات في الثانية.

1. إيه متوسط الوقت للنجاح مع check واحد؟
2. ومع اتنين checks مستقلين؟
3. counter بيقفل الجهاز بعد 20 إنذار، والـ sensor بيشوف 90 % من المحاولات. إيه تقريبًا فرصة المهاجم ضد الـ check *الواحد*؟

## Solution
1. 2,000 محاولة، يعني 200 ثانية.
2. الحسبة 2,000^{2} = 4 مليون محاولة، يعني 400,000 ثانية، أو 4.6 يوم.
3. عشرين إنذار يقابلوا حوالي 22 محاولة. الفرصة حوالي 22/2,000 = 1.1 %. يعني الـ counter مع check واحد أحسن من الـ double check من غير counter، لأن المهاجم التاني محتاج صبر بس.
