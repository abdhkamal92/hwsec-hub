الـ Secure boot بيجاوب سؤال واحد: هل الكود اللي هيشتغل دلوقتي مصرّح بيه؟ هنا هنمشي مع السلسلة من أول instruction، وبعدها ناخد الأجزاء اللي بتقع في الواقع: الـ updates، والـ rollback، والفرق بين verified و measured.

## نقطة التثبيت
الثقة ما بتطلعش من ولا حاجة. أول حلقة هي كود ما يتغيرش، في mask ROM، ومعاه hash لـ public key في الـ fuses. تخزين الـ hash بدل الـ key بيوفر fuses: 256 bits بدل 3,072، أو للـ post-quantum keys حوالي 20,000.

```
ROM: read key K from the image header
     if SHA-256(K) != fused hash           -> stop
     if signature(K, image) is not valid   -> stop
     if image.version < rollback counter   -> stop
     copy into internal RAM *before* the check, run from there
```

آخر سطر سهل يتنسي. لو الـ ROM بيراجع الـ image في الـ external flash وبعدها بيشغّلها من هناك، اللي متحكم في الـ bus يقدر يدي image كويسة للمراجعة وواحدة تانية للتنفيذ. دي ثغرة time-of-check to time-of-use.

كود الـ ROM ما ينفعش يتعمله patch. لازم يبقى صغير، ومتراجع، ومتقوّي ضد الـ glitches زي الدرس اللي فات. الـ bug في الـ boot ROM بيعيش قد ما الـ hardware يعيش.

## إلغاء key
لو الـ signing key اتسرب، كل الأجهزة هتقبل software المهاجم. فخطط لأكتر من fused hash واحد، وكل واحد ليه fuse بيلغيه. وخلي الـ root key offline، وسيبه يوقّع intermediate keys هي اللي بتعمل الشغل اليومي.

## الـ Rollback
نسخة قديمة فيها خرم معروف لسه عليها signature سليمة. الـ signature بتقول *مين* عملها، مش هل لسه كويسة. monotonic counter في الـ hardware بيسجل أقل version مقبولة.

الـ counter لازم يترفع بس *بعد* ما الـ version الجديدة تشتغل بنجاح:

1. اكتب الـ image الجديدة في slot B، وسيب A.
2. اعمل boot لـ B كتجربة. الـ watchdog بيرجع لـ A لو B ما بلّغش نجاح.
3. لما B يبلّغ نجاح، علّم عليه إنه كويس، وبعدها ارفع الـ counter.

ارفع الـ counter أبدر من كده، و update فيه عيب هيعمل brick: الـ B مش شغال، والـ A بقى ممنوع. ولو الـ counter معمول من fuses، اعملهم ميزانية. fuse واحد لكل security release، و 64 fuses لعمر 15 سنة، يعني حوالي أربعة في السنة.

## الـ Verified والـ measured boot
| | Verified boot | Measured boot |
| بيعمل إيه | بيرفض الكود اللي مش موقّع | بيسجل إيه اللي اشتغل |
| مين بيقرر | الجهاز | طرف بعيد، بعدين |
| الـ root المعتاد | ROM و fuses | TPM بـ PCR registers |

الـ PCR ما يتكتبش فيه قيمة، يتعمله extend بس: PCR = H(PCR ‖ H(component)). القيمة النهائية معتمدة على كل component وعلى ترتيبهم. ومن هنا استخدامين: *attestation*، الجهاز بيوقّع قيم الـ PCR بتاعته، و *sealing*، الـ key بيطلع بس لما الـ PCRs يبقى فيها القيم المتوقعة.

## الـ DICE، لأجهزة من غير TPM
جهاز صغير يقدر يشتق هوية من الـ software بتاعه. أول layer بتجمع secret خاص بالجهاز مع hash الـ layer اللي بعدها: CDI = KDF(UDS, H(layer 1)). وبعدها بتقفل الـ UDS لحد الـ reset الجاي. لو layer 1 اتغيرت، الـ CDI بتاعها بيتغير، ومعاه كل key مشتق بعدها. الـ malware ما يقدرش يستخدم keys النسخة السليمة، لأنه عمره ما بيشوفها.

> الـ signature بتثبت المصدر. والـ counter بيثبت الـ freshness. والـ measurement بيثبت إيه اللي اشتغل فعلًا. وغالبًا محتاج التلاتة.

## الـ secure boot ما بيعملش إيه
بيراجع في البداية. البرنامج اللي اتهاجم بعدها بساعة كان لسه متراجع صح. الحماية وقت التشغيل، والـ isolation، والـ attestation بييجوا فوق ده.

## Exercise
جهاز فيه RSA-3072 key، الـ hash بتاعه في الـ fuses، ومعاه 32 rollback fuses.

1. طريقة الـ hash بتوفر كام fuse مقارنة بتخزين الـ modulus؟
2. المنتج بيعيش 12 سنة. كام security release في السنة تقدر ترفع الـ counter؟
3. developer اقترح يزود الـ counter كأول خطوة في التثبيت، "عشان ما حدش يقدر يرجع". قول تسلسل الأحداث اللي بيموّت الجهاز.

## Solution
1. الحسبة 3,072 − 256 = 2,816 fuses، من غير حساب الـ redundancy.
2. الحسبة 32/12 ≈ 2.7 في السنة. مش لازم كل release ترفعه. ارفعه بس لما release تقفل خرم ما ينفعش يرجع.
3. الـ counter راح لـ version 8. الكهربا قطعت والـ image بتتكتب، أو version 8 فيها عيب. الـ version 7 سليمة، بس الـ ROM بيرفضها. ومفيش أي image مقبولة فاضلة.
