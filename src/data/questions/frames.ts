export const framesQ = `
f-types|match|e|صل نوع الإطار بوظيفته.|Management=Manage the BSS;;Control=Control access to the medium;;Data=Layer 3–7|الشريحة 2.|2
f-types|mcq|e|ما قيمة Type لإطارات الإدارة؟|0;;1;;2;;3|type of 0 in the frame control field.|7
f-types|mcq|e|إلى أي نوع ينتمي ACK؟|Control;;Management;;Data;;Beacon|الإقرار من وظائف إطارات التحكم.|19
f-types|frame|m|Frame Control = 0xb400. ما الإطار؟|RTS;;Beacon;;QoS Data;;Authentication|b4 = 1011 01 00 ⇐ ‏Type 1, Subtype 11.|7
f-types|frame|h|Frame Control = 0x8841. ما النوع؟|QoS Data;;Beacon;;CTS;;Probe Request|88 = 1000 10 00 ⇐ ‏Type 2, Subtype 8.|7
f-types|wrong|e|صحح المصطلح: «Data frames — تدير BSS بالاستكشاف والارتباط والتجوال».|Management;;Management frames;;Management frame|إدارة BSS وظيفة إطارات الإدارة.|7
f-msdu|mcq|e|ما MSDU؟|حمولة الطبقات 3–7 داخل إطار البيانات;;الإطار كاملًا;;ذيل الإطار;;عنوان المستقبل|الشريحة 3.|3
f-msdu|mcq|e|ما أقصى حجم MSDU في رسم المحاضرة؟|2304 Bytes;;1500 Bytes;;1024 Bytes;;64 Bytes|0–2304 bytes.|3
f-msdu|wrong|e|صحح المصطلح: «MSDU — الإطار اللاسلكي كاملًا بترويسته وجسمه وذيله».|MPDU;;MAC Protocol Data Unit|MPDU تغلف MSDU.|3
f-msdu|calc|m|حزمة IP بحجم 1500 Byte مع LLC/SNAP بحجم 8. ما حجم MSDU بالبايت؟|1508~0.1~Byte|1500 + 8 = 1508.|3
f-msdu|calc|h|MSDU بحجم 1000 Byte، ترويسة 26 وFCS ‏4. ما حجم MPDU بالبايت؟|1030~0.1~Byte|26 + 1000 + 4 = 1030.|4
f-msdu|tf|m|FCS جزء من MSDU.|F|FCS في ذيل MPDU.|3
f-header|mcq|e|كم بايتًا طول Frame Control؟|2;;4;;6;;1|الشريحة 4.|4
f-header|mcq|m|كم بايتًا طول كل حقل عنوان؟|6;;2;;4;;48|48 بت = 6 بايت.|4
f-header|calc|h|احسب أقصى طول لترويسة MAC: ‏FC 2، Duration 2، أربعة عناوين 6، Seq 2، QoS 2، HT 4.|36~0.1~Byte|2+2+24+2+2+4 = 36.|4
f-header|match|m|صل الحقل بطوله.|Frame Control=2 Bytes;;Address 1=6 Bytes;;HT Control=0 or 4 Bytes;;Frame Body=Variable|الشريحة 4.|4
f-header|diagram|m|بحسب ألوان الشريحة 5، أي حقل إلزامي في كل الإطارات؟|Duration/ID;;Address 4;;HT Control;;QoS Control|الأخضر: Frame Control وDuration/ID وFCS.|5
f-header|mcq|h|متى يستخدم Address 4؟|عندما To DS = 1 وFrom DS = 1;;في كل Beacon;;في ACK;;عندما To DS = 0 وFrom DS = 0|حالة WDS.|5
f-header|tf|m|Address 1 هو دائمًا الوجهة النهائية للبيانات.|F|هو المستقبل المباشر؛ قد يكون AP.|4
f-control|calc|m|كم بتًا مجموع حقل Frame Control؟|16~0.01~bit|2+2+4+8 = 16.|5
f-control|mcq|e|كم بتًا طول Subtype؟|4;;2;;1;;8|الشريحة 5.|5
f-control|mcq|m|إطار من محطة إلى AP في شبكة Infrastructure يكون فيه:|To DS=1, From DS=0;;To DS=0, From DS=1;;To DS=1, From DS=1;;To DS=0, From DS=0|متجه إلى نظام التوزيع.|5
f-control|scenario|h|تلاحظ في Wireshark أن 40% من الإطارات فيها Retry = 1. ما الأقرب؟|تداخل أو إشارة ضعيفة تسبب إعادة الإرسال;;الشبكة مثالية;;كلمة المرور قصيرة;;SSID مخفي|Retry يعني إعادة إرسال.|5
f-control|match|m|صل العلم بمعناه.|Retry=إعادة إرسال;;More Frag=توجد أجزاء لاحقة;;Protected Frame=الجسم مشفر;;More Data=بيانات مخزنة لدى AP|أعلام Frame Control.|5
f-control|frame|h|البايت الأول من Frame Control هو 0x40. ما الإطار؟|Probe Request;;Beacon;;ACK;;Association Request|0100 00 00 ⇐ ‏Type 0, Subtype 4.|9
f-control|wrong|m|صحح المصطلح: «Subtype — حقل من بتين يحدد هل الإطار إدارة أو تحكم أو بيانات».|Type|Type بتان، وSubtype أربعة بتات.|5
f-fcs|mcq|e|كم بتًا طول FCS؟|32;;16;;48;;4|32-bit CRC.|6
f-fcs|tf|m|CRC32 طريقة تشفير تحمي سرية البيانات.|F|هو كشف أخطاء فقط.|6
f-fcs|mcq|e|ماذا يفعل المستقبل عند اكتشاف إطار تالف؟|يتجاهله ولا يرسل ACK;;يرسل ACK ثم يصلحه;;يرسل RTS;;يغير القناة|الشريحة 6.|6
f-fcs|tf|m|لا ترى الإطارات التالفة عادة في Wireshark لأن المحطة تسقطها قبل نظام التشغيل.|T|ملاحظة المحاضر على الشريحة 6.|6
f-fcs|scenario|h|لم يصل ACK إلى المرسل رغم وصول البيانات سليمة. ماذا يفعل المرسل؟|يعيد الإرسال مع Retry = 1;;يعد العملية ناجحة;;يقطع الاتصال فورًا;;يغير SSID|غياب ACK يعني إعادة الإرسال.|6
f-fcs|frame|m|في الشريحة 17 تظهر FCS Status: Unverified. ماذا يعني ذلك؟|لم يتحقق البرنامج من القيمة;;الإطار تالف;;الإطار مشفر;;FCS مفقود|Unverified ليست Bad.|17
f-mgmt|match|m|صل Subtype بوصفه.|0000=Association request;;0100=Probe request;;1000=Beacon;;1011=Authentication|جدول الشريحة 7.|7
f-mgmt|mcq|m|ما Subtype لـ Deauthentication؟|1100;;1010;;1011;;0010|جدول الشريحة 7.|7
f-mgmt|mcq|m|أي إطار يستخدمه العميل عند الانتقال إلى AP أخرى في ESS نفسها؟|Reassociation request;;Beacon;;ACK;;CTS|ينقل الارتباط.|7
f-mgmt|calc|m|ما القيمة العشرية لـ Subtype ‏1011؟|11~0.01~|8 + 2 + 1 = 11.|7
f-mgmt|wrong|h|صحح المصطلح: «Disassociation — إنهاء المصادقة ومعها الارتباط».|Deauthentication|Disassociation تنهي الارتباط فقط.|7
f-mgmt|list|m|اذكر أربعة أعمال تقوم بها إطارات الإدارة بحسب المحاضرة.|Probing, associating, roaming, and disconnecting clients from the BSS.##Probing;;Associating;;Roaming;;Disconnecting|الشريحة 7.|7
f-scanning|mcq|e|في أي مسح يرسل العميل Probe Request؟|Active;;Passive;;كلاهما;;لا شيء منهما|الشريحة 8.|8
f-scanning|tf|e|المسح السلبي يستغرق وقتًا أطول.|T|It takes more time.|8
f-scanning|frame|m|في الشريحة 9، SSID في Probe Request بطول 0. ما اسمه؟|Wildcard SSID;;Hidden BSSID;;Open System;;ESSID|يعني أن أي شبكة قد ترد.|9
f-scanning|frame|m|في الشريحة 9، ما القناة في Probe Response؟|161;;149;;1;;6|DS Parameter set: Current Channel: 161.|9
f-scanning|frame|m|ما عنوان المستقبل في Probe Request بالشريحة 9؟|ff:ff:ff:ff:ff:ff;;48:89:e7:ac:7e:48;;2c:d0:2d:ee:2b:ef;;00:00:00:00:00:00|Broadcast.|9
f-scanning|calc|h|مسح سلبي لـ 13 قناة بانتظار 110 ms لكل قناة. ما الزمن الكلي بالثواني؟|1.43~0.01~s|13 × 0.110 = 1.43 s.|8
f-scanning|scenario|m|عميل ينتظر 50 ms على كل قناة ويفوته بعض الشبكات. لماذا؟|لأن Beacon يُرسل كل 102.4 ms افتراضيًا;;لأن القناة طويلة;;لأن RTS مفقود;;لأن FCS خاطئ|لم ينتظر بما يكفي.|8
f-scanning|wrong|m|صحح المصطلح: «Beacon — إطار يرسله العميل ليسأل عن الشبكات المتاحة».|Probe Request|Beacon ترسله AP دوريًا.|8
f-beacon|calc|e|حوّل 100 TU إلى ms.|102.4~0.01~ms|100 × 1024 µs = 102.4 ms.|14
f-beacon|calc|m|حوّل 102 TU إلى ms.|104.448~0.01~ms|102 × 1.024 = 104.448؛ يطابق الشريحة 16.|16
f-beacon|calc|m|كم Beacon تقريبًا في الثانية عند فترة 100 TU؟ (منزلتان)|9.77~0.03~|1000 / 102.4 = 9.77.|14
f-beacon|calc|h|شبكة تبث Beacon كل 204.8 ms. كم TU؟|200~0.1~TU|204800 / 1024 = 200.|14
f-beacon|mcq|e|ما وظيفة Timestamp؟|مزامنة الوقت بين المحطات;;تحديد القناة;;التشفير;;كشف الأخطاء|الشريحة 14.|14
f-beacon|mcq|m|ما الاسم الكامل لـ TBTT؟|Target Beacon Transmit Time;;Total Beacon Transfer Time;;Time Between Two Transmissions;;Target Bit Transfer Table|الشريحة 10.|10
f-beacon|tf|e|القيمة الافتراضية 100 TU تساوي 100 ms بالضبط.|F|تساوي 102.4 ms.|14
f-beacon|list|m|اذكر المكونات الأساسية الخمسة لجسم Beacon في الشريحة 14.|Timestamp, beacon interval, capability information, SSID, supported rates.##Timestamp;;Beacon interval;;Capability information;;SSID;;Supported rates|الشريحة 14.|14
f-ies|fill|m|RSN = Robust Security ______.|Network|ملاحظة المحاضر على الشريحة 13.|13
f-ies|frame|m|في الشريحة 13، طول SSID = 0 داخل Beacon. ما الدلالة؟|Hidden SSID;;الشبكة مفتوحة;;الإطار تالف;;IBSS|AP لا تعلن الاسم.|13
f-ies|frame|m|في الشريحة 13، ما Primary Channel؟|149;;161;;1;;36|HT Information: Primary Channel 149.|13
f-ies|frame|h|في RSN بالشريحة 13: ‏AES (CCM) وPSK. ما نوع الأمان؟|WPA2-Personal;;شبكة مفتوحة;;WEP;;WPA2-Enterprise|PSK = مفتاح مشترك، وAES (CCM) = CCMP.|13
f-ies|tf|m|إخفاء SSID حماية كافية للشبكة.|F|يظهر الاسم في إطارات Probe وAssociation.|13
f-ies|match|m|صل رقم Tag باسمه.|0=SSID;;3=DS Parameter set;;48=RSN Information;;221=Vendor Specific|لقطات الشرائح 11 و13.|13
f-capability|frame|m|Capability Info = 0x1001. هل الشبكة محمية؟|لا، بت Privacy = 0;;نعم، WPA2;;نعم، WEP;;لا يمكن المعرفة من أي حقل|البت 4 يساوي صفرًا وSSID=OPEN.|16
f-capability|frame|h|أي بتات مفعلة في 0x1431؟|0 و4 و5 و10 و12;;1 و3 و4;;0 و1 و2;;15 و14 و13|0001 0100 0011 0001.|12
f-capability|mcq|m|ESS = 1 وIBSS = 0 يعني:|شبكة Infrastructure;;شبكة Ad-hoc;;شبكة مخفية;;شبكة WDS فقط|المرسل نقطة وصول.|14
f-capability|tf|e|حقل Capability يبين هل الشبكة Ad-hoc أم Infrastructure.|T|الشريحة 14.|14
f-auth|frame|m|في الشريحة 17 ‏SEQ = 0x0002. من المرسل غالبًا؟|AP ردًا على المحطة;;المحطة في أول طلب;;المبدّل;;خادم DHCP|SEQ 1 طلب، وSEQ 2 رد.|17
f-auth|frame|e|في الشريحة 17 ‏Status code: 0x0000. ماذا يعني؟|Successful;;Rejected;;Timeout;;Encrypted|0 = نجاح.|17
f-auth|tf|m|Open System يعني أن الشبكة بلا كلمة مرور.|F|في WPA2 تُستخدم Open System ثم يأتي 4-Way Handshake.|17
f-auth|mcq|m|ما الترتيب الصحيح لانضمام محطة إلى الشبكة؟|Authentication ثم Association ثم Data;;Association ثم Authentication ثم Data;;Data ثم Association ثم Beacon;;ACK ثم Beacon ثم Data|المصادقة تسبق الارتباط.|7
f-auth|calc|m|كم بايتًا الحقول الثابتة في جسم إطار المصادقة (دون Challenge Text)؟|6~0.01~Byte|2 + 2 + 2 = 6 كما في Fixed parameters (6 bytes).|17
f-csma|mcq|e|ماذا تعني CA في CSMA/CA؟|Collision Avoidance;;Collision Acknowledgment;;Channel Access;;Carrier Amplitude|تجنب التصادم.|18
f-csma|diagram|m|في المخطط، ماذا يحدث إذا كانت القناة مشغولة؟|Wait for Random Backoff Time;;Transmit RTS فورًا;;إنهاء العملية;;إرسال ACK|ثم يعاد فحص القناة.|18
f-csma|diagram|m|إذا لم يصل CTS في المخطط فإن المحطة:|تنتظر Backoff وتعيد المحاولة;;ترسل البيانات مباشرة;;تنتقل إلى 5 GHz;;ترسل Beacon|سهم No يعود إلى Backoff.|18
f-csma|tf|m|CSMA/CA يمنع كل التصادمات تمامًا.|F|يقلل احتمالها فقط.|18
f-csma|wrong|e|صحح المصطلح: «802.11 تستخدم CSMA/CD».|CSMA/CA;;CSMA-CA;;CSMA CA|CSMA/CD للإيثرنت التقليدي.|18
f-csma|scenario|h|محطتان اختارتا Backoff ‏3 و7. أرسلت الأولى أولًا. كم يبقى في عداد الثانية؟|4;;7;;3;;0|تجمّد العداد بعد انقضاء 3 فترات.|18
f-rts|mcq|e|متى يستخدم RTS؟|قبل الإطارات الكبيرة;;قبل كل Beacon;;بعد ACK;;مع Broadcast|large frames.|20
f-rts|tf|m|يمكن حجز الوسط بـ RTS/CTS لإطارات Broadcast.|F|only for unicast frames.|20
f-rts|mcq|m|من يحدد معنى «كبير» لإطار RTS؟|RTS threshold في تعريف البطاقة;;طول SSID;;حجم FCS;;القناة|الشريحة 20.|20
f-rts|mcq|m|ما الترتيب الصحيح لتبادل RTS/CTS؟|RTS → CTS → DATA → ACK;;CTS → RTS → DATA → ACK;;RTS → DATA → CTS → ACK;;DATA → RTS → ACK → CTS|بين كل إطارين SIFS.|21
f-rts|match|e|صل الإطار بمعناه.|RTS=طلب إرسال;;CTS=إذن بالإرسال;;ACK=إقرار بالاستلام|الشريحة 20.|20
f-rts|scenario|h|محطتان لا تسمع إحداهما الأخرى وتتصادمان عند AP. ما الآلية المساعدة؟|RTS/CTS;;إخفاء SSID;;زيادة SIFS يدويًا;;إلغاء ACK|مشكلة Hidden Node.|20
f-rts|tf|m|اعتمدت آلية حماية 802.11g إطار CTS لتجنب التداخل مع المحطات الأقدم.|T|الشريحة 20.|20
f-nav|calc|m|SIFS=10، CTS=30، DATA=200، ACK=30 µs. احسب Duration في RTS.|290~0.01~µs|30 + 30 + 200 + 30 = 290.|21
f-nav|calc|m|إذا كانت Duration في RTS ‏290 µs وCTS=30 وSIFS=10، فما Duration في CTS؟|250~0.01~µs|290 − 30 − 10 = 250.|21
f-nav|calc|h|SIFS=16، CTS=28، DATA=300، ACK=28 µs. احسب Duration في CTS.|360~0.01~µs|RTS = 404؛ ‏404 − 28 − 16 = 360.|21
f-nav|calc|m|إطار بيانات موجه يليه ACK فقط: SIFS=10 وACK=30 µs. ما Duration في إطار البيانات؟|40~0.01~µs|يغطي ما بعد البيانات: SIFS + ACK = 40.|21
f-nav|mcq|m|كم فترة SIFS في Duration الخاصة بـ RTS؟|3;;2;;1;;4|قبل CTS وقبل DATA وقبل ACK.|21
f-nav|match|h|صل المصطلح بطبيعته.|SIFS=فاصل زمني بين إطارين;;Duration=قيمة داخل الإطار;;NAV=مؤقت داخل المحطة|ثلاثة مفاهيم مترابطة.|21
f-nav|wrong|m|صحح المصطلح: «SIFS — مؤقت في المحطة يمنعها من الإرسال حتى انتهاء الحجز».|NAV;;Network Allocation Vector|SIFS فاصل قصير لا مؤقت حجز.|21
f-fragment|calc|h|مدة Fragment X تساوي 500 µs وACK=30 وSIFS=10. ما مدة ACK X؟|460~0.01~µs|500 − 30 − 10 = 460.|21
f-fragment|diagram|m|في مخطط الشريحة، ماذا يأتي بعد Fragment X؟|SIFS ثم ACK X;;Fragment X+1 مباشرة;;Beacon;;RTS جديد|كل جزء يُقر وحده.|21
f-fragment|tf|m|عند تلف جزء واحد يعاد إرسال كل الأجزاء.|F|يعاد الجزء التالف فقط لأن لكل جزء ACK.|21
f-data|diagram|m|أي نوع لا يحمل بيانات بحسب الجدول؟|Null;;Data;;Data+CF-Ack;;Data+CF-Poll|Null إطار بلا حمولة.|23
f-data|diagram|h|أي نوع ترسله AP فقط؟|CF-Poll;;Data;;Null;;CF-Ack|كل ما يحوي CF-Poll.|23
f-data|calc|m|كم نوعًا في جدول الشريحة 23 يحمل بيانات؟|4~0.01~|الأنواع التي تبدأ بكلمة Data.|23
f-data|mcq|m|أي إطار يستخدم في Contention-based بحسب الجدول؟|Data;;CF-Poll;;CF-Ack;;Data+CF-Poll|Data وNull فقط.|23
f-data|tf|e|كل إطار من نوع Data يحمل بيانات فعلية.|F|Null وCF-Ack وغيرهما لا تحمل.|23
`
