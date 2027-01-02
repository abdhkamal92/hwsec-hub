الـ NTT بيحدد الـ area والسرعة وجزء كبير من تسريب أي lattice accelerator. هنا هنفككه، من العد لحد الـ floorplan.

## ليه نعمل transform
ضرب اتنين polynomials فيهم 256 coefficients بالطريقة المباشرة بياخد 256 × 256 = 65,536 عملية ضرب. الـ number theoretic transform هو FFT بأرقام صحيحة مظبوطة modulo q. وفي الـ transformed domain، الضرب بيبقى تقريبًا عنصر في عنصر.

محتاج root of unity. مع q = 3,329، الحسبة q − 1 = 3,328 = 2^{8} × 13. يبقى فيه عنصر الـ order بتاعه 256، اللي هو 17، بس مفيش واحد الـ order بتاعه 512. عشان كده الـ transform بتاع Kyber بيقف قبل النهاية بـ layer: سبع layers، وبينتهي بـ 128 polynomial صغيرين من الدرجة 1.

```
butterflies per NTT      :  7 × 128        = 896
two forward, one inverse :  3 × 896        = 2,688
base multiplications     :  128 × 5        =   640
scaling after the inverse:                    256
total                                       ≈ 3,584     instead of 65,536
```

## الـ butterfly
```
t = w · b mod q
a' = a + t mod q        b' = a - t mod q
```

multiplier واحد، و reduction واحدة، و adder واحد، و subtractor واحد. والمعاملات w ثوابت من جدول فيه 128 entry.

## الـ Reduction من غير divider
الـ **Barrett** بيبدل القسمة على q بضرب: الحسبة q^{−1} × 2^{24} ≈ 5,039.6، بنقربها لتحت لـ 5,039. وبعدها quotient = (x × 5,039) >> 24، و r = x − quotient × q، ووراها طرح مشروط مرة واحدة بالكتير.

مثال x = 10,000,000: الحسبة 10^{7} × 5,039 / 2^{24} = 3,003.5، يعني الـ quotient هو 3,003. و r = 10,000,000 − 3,003 × 3,329 = 3,013. أقل من q، وصح.

الـ **Montgomery** بيقسم على power of two بدل كده، ومحتاج الأرقام في شكل خاص. مناسب لـ hardware فيه عمليات ضرب ورا بعض.

عمرك ما تستخدم general divider هنا: وقته معتمد على الـ operand. في 2024 شغل KyberSlash ورّى إن قسمة في الـ reference code سرّبت الـ secret key على كذا processor.

الـ reductions الاتنين الـ input range بتاعهم صغير كفاية إنك تختبرهم *بالكامل*: الحسبة 3,329^{2} ≈ 11 مليون product. الـ exhaustive simulation بتاخد ثواني وبتغني عن كل النقاش.

## على الـ chip
| Block | يستاهل اهتمام قد إيه |
| Butterfly units | قليل: كام ألف gate لكل واحدة |
| Coefficient memory | كبير، والـ access pattern بتاعها هو اللي بيحدد السرعة |
| SHA-3 core | غالبًا أكبر logic block، وهو الـ bottleneck |

مع butterfly واحدة كل cycle، الـ NTT بياخد 896 cycles ومحتاج قرايتين وكتابتين كل cycle. اتنين dual-port memories، أو memory واحدة فيها أزواج coefficients في word واحدة، بيحلوا ده. وحدتين butterfly بينصّوا الوقت بس لو الـ memory بتدي الضعف. في الـ floorplanning، ابدأ بالـ memories، وبعدها حط الـ SHA-3، وحط الـ butterflies بينهم.

الـ SHA-3 هو الغالب لأن الـ matrix A بتتولد من seed. غلطة منتشرة إنك تحسّن الـ NTT لحد ما يبقى أسرع عشر مرات من المطلوب، والوقت الكلي يا دوب بيتحرك.

## بيسرّب فين
في الـ decapsulation، الـ secret polynomial بيتضرب في قيم من الـ ciphertext، والمهاجم عارفها. وده بالظبط وضع الـ correlation analysis من درس 5.2. الـ Masking محتاج *arithmetic* shares (الـ s = s0 + s1 mod q) للـ NTT، و *Boolean* shares للـ SHA-3. التحويل بينهم غالي، وهو المكان اللي التصميمات بتغلط فيه.

> الـ transform مشكلة محلولة. الـ memory والـ hash وتحويل الـ masks هم اللي بيحسموا التصميم بتاعك.

## Exercise
accelerator على 200 MHz فيه butterfly واحدة كل cycle.

1. الـ NTT الواحد ياخد قد إيه؟
2. الـ ML-KEM-768 decapsulation محتاج 11 transform: 3 forward و 1 inverse لفك التشفير، وبعدهم 6 forward و 1 inverse للـ re-encryption. افترض إن الـ public key متخزن في الـ transformed form. ده وقت قد إيه؟
3. الـ SHA-3 محتاج 24 cycles لكل permutation، ومطلوب حوالي 40 permutation. أنهي جزء يتحسن الأول؟

## Solution
1. الحسبة 896/200 MHz = 4.5 µs.
2. الحسبة 11 × 896 = 9,856 cycles، يعني حوالي 49 µs.
3. الـ SHA-3: الحسبة 40 × 24 = 960 cycles، يعني 4.8 µs. في التصميم *ده* الـ NTT هو الغالب مش الـ hash، فزوّد butterfly units. لو الـ SHA-3 كان بالـ software بحوالي 10,000 cycles لكل permutation، كان هياخد 2 ms والإجابة كانت هتتعكس. دايمًا احسب الميزان بتاع تصميمك إنت الأول.
