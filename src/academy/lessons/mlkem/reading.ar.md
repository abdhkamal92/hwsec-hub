الـ ML-KEM قايم على فكرة واحدة: المعادلات الخطية سهلة، والمعادلات الخطية اللي فيها أخطاء صغيرة صعبة. هنا هنحل مثال لعبة بالإيد، وبعدها نبص على الـ noise budget بالأرقام الحقيقية.

## الـ Learning with errors
لو معاك A و t = A·s mod q، الـ Gaussian elimination بيلاقي s على طول. دلوقتي زوّد error صغير: t = A·s + e. الـ elimination بيضرب ويجمع معادلات، والأخطاء بتكبر مع كل خطوة، وبعد كام خطوة بتغطي كل حاجة. في الأبعاد الكبيرة ما حدش يعرف طريقة فعالة، لا classical ولا quantum.

## مثال لعبة بالإيد
خد q = 97، والبعد 1، لـ bit واحد.

```
public A = 35,  secret s = 3,  error e = 2
t = 35·3 + 2 = 107 mod 97 = 10            public key (35, 10)

Encrypt bit m = 1 with r = 2, e1 = 1, e2 = -1 :
u = A·r + e1       = 71
v = t·r + e2 + 48  = 20 - 1 + 48 = 67      (48 is about q/2)

Decrypt:  v - s·u = 67 - 213 = -146 mod 97 = 48
48 is close to q/2  ->  m = 1
```

شغال ليه؟ عوّض بالتعريفات:

```
v - s·u = (As + e) r + e2 + m·q/2 - s(Ar + e1)
        = m·q/2  +  ( e·r + e2 - s·e1 )
```

الحدود الكبيرة A·s·r بتلغي بعضها. اللي بيفضل هو الرسالة و noise صغير، هنا 2·2 − 1 − 3·1 = 0. الـ decoding بيسأل بس القيمة أقرب لـ 0 ولا لـ q/2. وخد بالك إن r كمان صغير، لأنه بيشتغل كـ secret تاني.

## الأرقام الحقيقية
| | ML-KEM-512 | ML-KEM-768 | ML-KEM-1024 |
| Module rank k | 2 | 3 | 4 |
| Public key, bytes | 800 | 1,184 | 1,568 |
| Ciphertext, bytes | 768 | 1,088 | 1,568 |
| المستوى المقصود | AES-128 | AES-192 | AES-256 |

هنا q = 3,329. كل رقم بيبقى polynomial فيه 256 coefficients، و A هي k × k matrix من الـ polynomials، بتتولد من seed حجمه 32-byte. راجع حجم الـ key: الحسبة 3 × 256 coefficients × 12 bits = 1,152 bytes، زائد 32 للـ seed، بتدي 1,184.

## الـ noise budget
الـ bit بيتفك غلط لو الـ noise أكبر من q/4 = 832. الـ noise هو مجموع مئات products صغيرة، فشكله تقريبًا normal. مع standard deviation حوالي 40 للـ scheme نفسه، الحد بيبقى عند 20σ. ضغط الـ ciphertext بيزود جزء أكبر، ولسه احتمال الفشل تحت 2^{−136} حسب الـ bounds المنشورة. الهامش ده مقصود، لأن كل decryption failure بيقول للمهاجم حاجة عن s.

## من تشفير لـ KEM
الـ scheme الأساسي آمن بس ضد اللي بيتنصت من بعيد. المهاجم اللي يقدر يبعت chosen ciphertexts ويشوف النتيجة سليمة ولا لأ بيعرف الـ secret في كام ألف query. الـ Fujisaki-Okamoto transform بيصلح ده: بعد فك التشفير، شفّر تاني وقارن بالـ ciphertext اللي وصل. لو مختلفين، رجّع pseudo-random key، *من غير error message*.

المقارنة دي أكتر نقطة حساسة في الـ implementation. لازم تبقى constant-time، ومحمية ضد الـ glitches والـ power analysis. لو اتفوّتت، ML-KEM بيرجع الـ scheme الضعيف.

> الـ noise هو القفل. لو قليل، الجبر بيفتحه. ولو كتير، صاحبه كمان مش هيعرف يفتحه.

## Exercise
استخدم مثال اللعبة بنفس الـ key (A = 35, t = 10, s = 3, q = 97).

1. شفّر m = 0 بـ r = 1, e1 = −1, e2 = 2. اكتب u و v.
2. فك التشفير.
3. الـ noise أقصاه كام في الـ scheme ده؟

## Solution
1. الـ u = 35 − 1 = 34. والـ v = 10 + 2 + 0 = 12.
2. الحسبة 12 − 3·34 = −90 mod 97 = 7. ده أقرب لـ 0 من 48، يبقى m = 0. راجع الـ noise: الحسبة e·r + e2 − s·e1 = 2 + 2 + 3 = 7.
3. أقل من q/4 ≈ 24 في القيمة المطلقة.
