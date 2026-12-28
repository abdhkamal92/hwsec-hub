كل حاجة سرية بتبدأ برقم ما حدش يقدر يتوقعه. هنا هنتعامل مع الـ true random generator كـ analog design عليه security specification، من الـ jitter لحد الـ seed.

## تلات blocks، تلات شغلانات
| Block | الشغلانة | ما يقدرش يعمل إيه |
| Noise source | يطلّع entropy من الفيزيا | يبقى من غير bias |
| Conditioner | يضغط لحد entropy شبه كاملة | يخلق entropy |
| DRBG | يمد لـ rate عالي | يساعد لو الـ seed كان ممكن يتخمّن |

أكتر سوء فهم منتشر: output *شكله* عشوائي ما بيثبتش حاجة. counter متشفر بـ AES بـ key ثابت بينجح في كل الـ statistical tests، واللي يعرف الـ key يقدر يتوقع كل bit. الـ entropy خاصية في المصدر، بتتبرر من physical model، مش خاصية في الـ sequence.

## الـ Jitter كمصدر
خد samples من ring سريع بـ clock بطيء. في كل cycle، الـ thermal noise بيضيف انحراف صغير مستقل، فعدم اليقين بيكبر مع *الجذر التربيعي* للوقت:

```
σ(k cycles) = σ_1 · √k
```

الـ ring السريع: period تساوي 1 ns، و σ_{1} = 2 ps. عايزين σ متراكمة حوالي نص الـ period، يعني 500 ps، عشان الـ phase تبقى عمليًا uniform. يبقى √k = 250، و k = 62,500 cycles، يعني 62.5 µs لكل bit، و 16 kbit/s من ring واحد.

مع jitter أصغر، وهو المعتاد، بيبقى أبطأ كمان. في الفيديو، 82,000 cycles على 500 MHz بيدوا 164 µs وحوالي 6 kbit/s. ممكن تاخد samples أسرع، بس كل bit ساعتها فيه entropy أقل. مفيش حاجة ببلاش.

الـ **Flicker noise** بيتراكم أسرع، تقريبًا linear مع الوقت، وشكله كأنه randomness كتير. بس هو مترابط على فترات طويلة، فالمهاجم اللي معاه قيم قديمة يقدر يتوقع جزء منه. الـ model الحريص بيحسب الجزء الـ thermal بس.

## شيل الـ bias
طريقة Von Neumann بتاخد أزواج: 01 → 0، و 10 → 1، وبترمي 00 و 11. لو الـ bits مستقلة باحتمال p، الناتجين الاتنين احتمالهم p(1 − p)، فالـ output متوازن بالظبط. الـ yield هو p(1 − p) لكل input bit: يعني 25 % عند p = 0.5، و 24 % عند p = 0.6. لو الـ bits *مترابطة* (correlated)، الضمان راح. الـ cryptographic conditioner، زي hash أو ضغط مبني على AES، أمتن. دخّل حوالي ضعف الـ entropy اللي بتطلّعها.

## الـ Health tests
المصدر ممكن يموت في السكوت، من ageing أو حرارة أو هجوم. الـ NIST SP 800-90B بيطلب اختبارين شغالين طول الوقت على الـ bits *الخام*:

- **Repetition count.** إنذار لما قيمة تتكرر C مرات. مع H = 0.5 bit لكل sample ونسبة false alarm تساوي 2^{−30}: الحسبة C = 1 + 30/0.5 = 61.
- **Adaptive proportion.** في window من 1,024 bits، إنذار لو قيمة واحدة بتظهر زيادة عن اللزوم.

اختبر قبل الـ conditioner. بعده حتى المصدر الميت شكله مثالي.

## الهجوم على المصدر
الـ rings بتعمل lock على إشارة دورية. لو مهاجم حقن frequency قريبة من بتاعت الـ ring في الـ supply، الـ jitter بالنسبة للإشارة دي بينهار. شغل منشور قلل المساحة بتاعت commercial chip بشكل رهيب بالطريقة دي. احمي نفسك بـ local regulator، وكذا ring بـ periods مفيش بينها نسبة بسيطة، و monitor بيقيس الـ jitter نفسه مش الـ bits بس.

## بداية التشغيل
الأنظمة غالبًا بتقع في *أول* boot: الـ keys بتتولد قبل ما يبقى فيه entropy كفاية. في 2012، scans كبيرة على الـ internet لقت أجهزة network كتير بتشترك في primes، يعني RSA keys تتكسر. امنع الـ key generation لحد ما الـ DRBG ياخد seed، وخزّن seed للـ boot الجاي.

> دوّر على الـ entropy في الفيزيا، وعدّها بـ model، واختبرها خام، وبعدها بس خلي شكلها حلو.

## Exercise
الـ ring الـ period بتاعته 2 ns والـ thermal jitter يساوي 1.5 ps لكل cycle. والـ raw bits فيها p(1) = 0.56 ومستقلة.

1. كام cycle لازم تتراكم عشان σ = 300 ps؟ والـ raw bit rate بيطلع كام؟
2. طريقة von Neumann بتدي كام output bit في الثانية؟
3. الـ seed من 256 bits ياخد وقت قد إيه؟

## Solution
1. الحسبة √k = 200، يعني k = 40,000 cycles، و 80 µs، و 12.5 kbit/s.
2. الحسبة 0.56 × 0.44 = 0.2464 لكل raw bit، يعني حوالي 3,080 bit/s.
3. الحسبة 256/3,080 = 83 ms. ده مقبول وقت الـ power-up، بس لو الـ software بيستناه.
