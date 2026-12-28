بين PUF كويس ونظام آمن فيه protocol. هنا هتاخد checklist لـ PUF protocols، وبعدها تقييم هادي للـ blockchain ومعاه حسبة. لو الـ thesis بتجمع الاتنين، دي الأسئلة اللي الـ reviewers هيسألوها.

## أربع أسئلة لكل PUF protocol
1. **إيه متخزن فين؟** جدول raw responses عند الـ server ده secret قيمته عالية. لو اتسرب، كل جهاز ممكن يتعمله clone.
2. **اللي بيتنصت يقدر يجمع إيه؟** الـ raw challenge-response pairs المكشوفة بتدرّب model.
3. **اللي ماسك الجهاز يقدر يعمل إيه؟** حد ماسكه ساعة يقدر يسأل أسئلة، إلا لو الـ interface بيمنع.
4. **إيه اللي بيحصل لو رسالة ضاعت؟** الـ protocols اللي بتحدّث secret في كل round بتفقد التزامن لما آخر رسالة تتمنع. ده denial of service بيكلف المهاجم packet واحدة.

الـ review بتاع تسعتاشر protocol سنة 2015 لقى إن أغلبهم وقع في واحدة من النقط دي. وقليل منهم اللي وقع في الـ PUF نفسه.

## البناء المحافظ
```
at power-up :  K = FuzzyExtractor( PUF, helper data )
request     :  server -> device :  nonce
answer      :  device -> server :  HMAC( K, nonce, identity, data )
then        :  erase K
```

اللي بيتفرج دلوقتي بيهاجم HMAC مش delay chain. التمن: key مستقر، و error correction، و server عارف K. لو الـ server ما ينفعش يعرفه، اشتق private key من K وسجّل الـ public key بس. ساعتها قايمة الـ server ما بقتش سر، بقى المهم *الـ integrity* بتاعتها بس.

## الـ ledger بيدي إيه
الجملة الأخيرة دي أحسن حجة للـ ledger. قايمة public keys، أو أحداث في حياة جهاز، مش محتاجة سرية بس ما ينفعش تتغير من غير ما حد ياخد باله.

| الاحتياج | Ledger | Signed database |
| ما حدش يغير entries قديمة في السكوت | آه | آه، مع hash منشور |
| كذا طرف مش بيثقوا في بعض بيكتبوا | آه | صعب |
| data سرية | لأ | آه |
| بيصلح entry غلط من مصدرها | لأ | لأ |

آخر سطر هو الـ oracle problem. الـ ledger بيحافظ على اللي اتكتب. لكن هل الـ sensor قال الحقيقة، أو هل الـ chip اللي في الـ package هو المتسجل، ده بيتقرر بره. والـ PUF مفيد هنا بالظبط: بيربط الـ entry بحاجة مادية.

## اكتب الـ root بس
افترض 16,384 قراءة كل واحدة 32 bytes في الساعة. كتابتهم كلهم بتكلف 524 KB في الساعة. الـ Merkle tree محتاجة root واحد 32 bytes. وإثبات إن قراءة تابعة ليه فيه log2(16,384) = 14 hashes، يعني 448 bytes، وبيفضل بره الـ chain.

## الـ hash ما بيخبيش secret صغير
لو الـ response فيه 20 bits، اللي شاف H(response) بيجرب الـ 1,048,576 قيمة كلهم في أقل من ثانية. اعمل hash بس لقيم فيها على الأقل 128 bits من الـ entropy، أو زوّد random salt من 128 bits وخليه سر. واللي بيتكتب مرة بيفضل، فالغلطة ما بتتسحبش.

## هل إنت محتاج واحد؟
اسأل بالترتيب ده. هل كذا طرف بيكتبوا؟ هل مفيش طرف كلهم بيقبلوه؟ هل التاريخ لازم يتراجع من غير ما تسأل حد؟ لو آه تلات مرات: permissioned ledger معقول. غير كده signed log بـ root منشور بيعمل نفس الحاجة بأقل.

> في الـ paper: الأول قول الـ threat اللي الـ signed log ما بيحلهوش. لو مش لاقي واحد، الـ ledger ديكور.

## Exercise
الـ supply chain بتسجل 1,000,000 chip. وكل entry هو public key من 32 bytes.

1. الـ Merkle proof لـ chip واحد حجمه قد إيه، مع hashes من 32 bytes؟
2. زميلك بيخزن SHA-256 لـ chip number طوله 32-bit "عشان يبقى مجهول". على 10^{8} hashes في الثانية، عكس كل الأرقام ياخد قد إيه؟
3. موزّع غشاش حط chip أصلي ومتسجل في board مزيفة. الـ ledger بيقول إيه؟

## Solution
1. الحسبة log2(10^{6}) ≈ 19.9، يعني 20 hashes، 640 bytes.
2. الحسبة 2^{32}/10^{8} = 43 ثانية.
3. بيقول إن الـ chip أصلي، وده صح. الجملة عن الـ board عمرها ما اتقالت. اربط الـ chip والـ board وقت التجميع، بـ entry موقّع من اللي جمّع، وإلا الـ ledger بيجاوب سؤال ما حدش سأله.
