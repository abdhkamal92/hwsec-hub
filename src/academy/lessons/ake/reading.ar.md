الـ authenticated key exchange لازم يدي أكتر من secret key. الطرفين لازم يتفقوا على *مين* اللي بيشاركه. هنا هنبني protocol زي ده، ونشرح اسم كل خاصية، ونعد الـ bytes لـ sensor.

## تلات خطوات لتصميم سليم
الـ **Plain Diffie-Hellman** بيديك key مع حد. واللي في النص بيعمل key مع كل ناحية.

الـ **Signed exchange.** الاتنين بيوقّعوا الـ public values. ما بقاش ينفع حد يغيرهم. بس Eve تقدر تشيل توقيع Alice وتحط توقيعها هي على نفس القيم. ساعتها Bob فاكر إنه بيشارك الـ key مع Eve، و Alice فاكرة إنها بتشاركه مع Bob. والـ Eve مش عارفة الـ key. لو Alice بعتت بعدها "حط ده في حسابي"، Bob هيحطه في حساب Eve. ده اسمه *identity misbinding*.

الـ **Binding.** الـ SIGMA construction بيضيف MAC على هوية الطرف نفسه، بـ key مشتق من الـ shared secret. الـ Eve ما تقدرش تحسب الـ MAC، لأنها مش عارفة الـ secret:

```
A -> B :  g^x
B -> A :  g^y,  B,  Sig_B(g^x, g^y),  MAC_Km(B)
A -> B :  A,  Sig_A(g^y, g^x),  MAC_Km(A)
session key = KDF( g^xy , hash of the whole conversation )
```

الـ hash بتاع المحادثة كلها، اللي اسمه transcript، هو العادة الحديثة. كل اللي اتقال بيدخل في الـ key، ومنه قايمة الـ algorithms المعروضة. لو مهاجم شال القوية من العرض، الطرفين هيطلعوا بـ keys مختلفة وهياخدوا بالهم.

## الخواص وأساميها
| الخاصية | السؤال |
| Implicit key authentication | هل الشريك المقصود بس هو اللي يقدر يعرف الـ key؟ |
| Key confirmation | هل أنا عارف إن الشريك حسبه فعلًا؟ |
| Forward secrecy | هل الـ sessions القديمة آمنة لو الـ long-term key اتسرب النهارده؟ |
| Resistance to key compromise impersonation | لو الـ key بتاعي *أنا* اتسرب، حد يقدر يعمل نفسه شخص تاني قدامي؟ |

الـ Forward secrecy محتاجة exponents جديدة بتتمسح فعلًا. في الـ chip ده بيشمل الـ registers، والنسخ المستخبية في الـ RAM، والـ retention cells بتاعت الـ sleep mode.

## الـ bytes بتكلف بطارية
في radios كتير، الإرسال بيكلف أكتر من الحساب. خد 0.25 µJ لكل bit، قيمة معقولة لـ low-power short-range radio:

```
TLS 1.3 handshake with certificates, ~3,000 bytes :  6.0 mJ
EDHOC with static keys, ~100 bytes                :  0.2 mJ
```

الـ coin cell فيها حوالي 2,400 J. فرق 6 mJ مش مهم مرة في اليوم، ومهم لو session بتبدأ كل دقيقة. الـ EDHOC (RFC 9528) بيحافظ على فكرة SIGMA ويضغط الـ encoding. والـ post-quantum keys بتقلب الحسبة تاني، لأن ML-KEM-768 لوحده محتاج 1,184 + 1,088 bytes.

## الـ PUF مكانه فين
الـ PUF بيطلّع الـ long-term private key من جديد وقت الـ power-up. والـ protocol نفسه بيفضل standard، ومعاه إثباتاته. ده التصميم المحافظ، والدفاع عنه في review أسهل من protocol جديد بـ raw responses.

> الـ key والأسماء تبع بعض. لو الأسماء مش جوه الحسبة، حد هيبدّلها.

## الإثبات والواقع
الإثبات بيغطي model. فيه protocols عليها إثباتات اتكسرت لأن الـ model ساب بره protocol تاني بنفس الـ key، أو state ممكن تتقري، أو implementation فوّت مراجعة public value. استخدم النسخة الحالية من protocol متدرس كويس، وما تشيلش الـ fields اللي شكلها "مالهاش لازمة".

## Exercise
الـ sensor بيبدأ 24 session في اليوم، بيبعت 100 bytes مع EDHOC أو 3,000 bytes مع TLS، على 0.25 µJ لكل bit. والبطارية فيها 2,400 J.

1. قد إيه طاقة بتروح في الـ handshakes في عشر سنين، في كل حالة؟
2. المصمم بدّل الـ ephemeral keys بـ static عشان يوفر 64 bytes. أنهي خاصية ضاعت؟
3. الـ certificate بيتبعت، بس الـ signature بتغطي الـ public values بس. أنهي هجوم بيرجع؟

## Solution
1. 87,600 session. الـ EDHOC: الحسبة 87,600 × 800 bits × 0.25 µJ = 17.5 J، أقل من 1 %. الـ TLS: 526 J، يعني 22 % من البطارية.
2. الـ Forward secrecy. اللي ياخد الـ static key بعدين يقدر يفك كل الـ sessions المتسجلة.
3. الـ Identity misbinding، إلا لو MAC أو الـ signature بيربط الهوية بالـ key ده.
