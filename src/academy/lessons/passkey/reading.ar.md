الـ passkeys شكلها بسيط للمستخدم، والأمان بتاعها واقف على كام تفصيلة دقيقة. هنا هتعرف إيه اللي بيتوقّع، والـ server لازم يراجع إيه، وأنهي جزء من الوعد معتمد على الـ hardware.

## ليه الكود اللي بيتكتب بالإيد مالوش حل
الست أرقام اللي في الـ app هم `HMAC(secret, floor(time / 30))` مقصوصين لست أرقام. الرياضة سليمة. المشكلة في القناة: بني آدم بيقرا الكود ويكتبه في أي حتة يتطلب منه. موقع relay بينقله في نفس الوقت اللي هو صالح فيه، والبنك بيشوف كود صح من مستخدم صح. ولو قصّرت مدة الصلاحية مش هيفرق، لأن الـ relay بياخد أقل من ثانية.

وفيه ضعف كمان ناحية الـ server. الـ app والـ server معاهم *نفس* الـ secret، فلو الـ database بتاعت الـ server اتسرقت، الحرامي يقدر يولّد أكواد كل الناس. الـ public-key methods بتشيل المشكلتين.

## إيه اللي بيحصل في passkey login
فيه تلات لاعبين: الموقع (اسمه relying party)، والـ browser، والـ authenticator اللي ماسك الـ key.

1. وقت التسجيل، الـ authenticator بيعمل key pair مخصوص للـ identifier بتاع الموقع ده، مثلًا `bank.example`. الموقع بيخزن الـ public key و credential ID.
2. وقت الـ login، الموقع بيبعت random challenge جديد.
3. الـ browser بيعمل record صغير فيه الـ challenge والـ **origin اللي هو فعلًا متصل بيه**، ويعمله hash.
4. الـ authenticator بيتأكد من المستخدم (صباع أو وش أو PIN)، وبيوقّع الـ data بتاعته مع الـ hash ده. الـ data بتاعته فيها hash للـ identifier بتاع الموقع، و flags زي "user present" و "user verified"، و counter.

صفحة phishing على `bank-login.example` بتفشل مرتين. الـ browser مش هيعرض أصلًا key بتاع `bank.example`، ولو حصل واتعملت signature، الـ origin الغلط هيبقى جواها. وتركيز المستخدم مالوش أي دور.

## الـ server لازم يراجع إيه
الـ protocol قوي على قد المراجعة. الـ server اللي بيراجع الـ signature وبيفوّت الباقي بيرمي الحماية.

- الـ challenge هو اللي هو بعته، ومستخدم مرة واحدة.
- الـ origin هو بتاعه بالظبط.
- الـ hash بتاع الـ identifier مطابق.
- الـ flag بتاع "user verified" متفعّل، لو الـ policy طالبة كده.
- الـ signature صحيحة بالـ public key المتخزن للحساب ده.

الـ counter كان الغرض منه يكشف الـ keys المنسوخة. الـ synced passkeys غالبًا بتبعت صفر، فهو بالكتير إشارة.

## نوعين keys، و threat model لكل واحد
| | Synced passkey | Device-bound key |
| الـ private key عايش فين | في كل أجهزة الحساب، ومتشفر وهو بيتنقل | في secure element واحد أو token |
| الجهاز ضاع | ما ضاعش حاجة | محتاج key تاني متسجل |
| أضعف نقطة | الـ cloud account وطريقة استرجاعه | هجمات physical على الـ token |
| مناسب لـ | الجمهور وأغلب الموظفين | الـ administrators، الـ signing، المدفوعات |

الـ attestation بتخلي الشركة تفرق بينهم. وقت التسجيل، الـ token يقدر يثبت موديله بـ certificate من المصنّع. ده مفيد جوه شركة، وسؤال privacy على الويب العام، عشان كده المواقع العادية غالبًا ما بتطلبهوش.

## الـ hardware اللي تحت
جملة "الـ key ما يتنسخش" دي جملة عن chip. في 2024 شغل EUCLEAK ورّا side channel في كود الـ ECDSA بتاع library من Infineon مستخدمة على نطاق واسع: مع physical access، و token مفتوح، ومعدات معمل، والـ PIN بتاع المستخدم أو تعاونه لما يكون مطلوب، الباحثين طلّعوا الـ private key. ده ما كسرش FIDO، ومقاومة الـ phishing فضلت سليمة. بس ورّا إن "ما يتنسخش" معناها دايمًا "ما يتنسخش بواسطة مهاجم بالميزانية دي".

> مقاومة الـ phishing جاية من الـ origin اللي جوه الـ signature. ومقاومة النسخ جاية من الـ chip. دول وعدين منفصلين، ولازم تختبر كل واحد لوحده.

## الطريق اللي بيلف حواليها: الـ recovery
المهاجمين نقلوا من الـ login لطريق الـ recovery: الـ help desk، والـ SMS fallback، وصفحة "add a new device"، والـ session cookie اللي بتطلع بعد login مثالي. لما تراجع نظام، اكتب *كل* طريقة ممكن حد ياخد بيها session، وعلّم على أضعفها. الـ passkey اللي جنبها SMS fallback قوتها قوة SMS.

## Exercise
شركة شغّلت الـ passkeys. الـ server بيراجع الـ signature والـ public key بتاع الحساب، بس developer شال مراجعة الـ origin عشان "كانت بتفشل في الـ test environment".

1. الـ browser لسه بيرفض يستخدم الـ key على domain تاني. هل فيه مهاجم بقى يكسب دلوقتي؟
2. قول check تاني لو اتشال هيسمح بـ replay.

## Solution
1. آه. مراجعة الـ browser بتحمي مستخدم عنده browser سليم على domain مالوش علاقة. المراجعة الناقصة في الـ server بتفرق لما الـ origin يبقى *قريب*: key معمول لـ `company.example` ممكن يتستخدم من أي subdomain تحته. المهاجم اللي مسيطر على subdomain واحد منسي، زي صفحة تسويق قديمة، يقدر يطلب signature حقيقية من هناك، والـ server ما بقاش بياخد باله إن الـ origin غلط. ومراجعة الـ server بتغطي كمان bugs الـ clients.
2. الـ challenge. لو الـ server ما أصرّش على challenge جديد بتاعه ومستخدم مرة واحدة، أي رد متسجل هيشتغل تاني. دي خاصية الـ freshness بتاعت درس 3.2.
