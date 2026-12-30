"""Devanagari -> everyday Roman-script Hinglish for on-screen captions."""
import re
C = dict(zip('कखगघङचछजझञटठडढणतथदधनपफबभमयरलवशषसह', 'k kh g gh n ch chh j jh n t th d dh n t th d dh n p ph b bh m y r l v sh sh s h'.split()))
NUKTA = {'क': 'q', 'ख': 'kh', 'ग': 'g', 'ज': 'z', 'ड': 'd', 'ढ': 'dh', 'फ': 'f'}
V = dict(zip('अआइईउऊऋएऐओऔ', ['a','aa','i','ee','u','oo','ri','e','ai','o','au']))
M = dict(zip('ािीुूृेैोौॉ', ['a','i','i','u','u','ri','e','ai','o','au','o']))
EXTRA = 'वही=wahi वाक्य=vaakya दीवार=deewar दीवारें=deewarein दीवारों=deewaron फ़र्श=farsh शब्द=shabd शब्दों=shabdon वैसे=waise हवा=hawa ज़मीन=zameen तस्वीर=tasveer तस्वीरें=tasveerein शरीर=shareer धीमा=dheema धीमी=dheemi सीधा=seedha सीधे=seedhe बीच=beech पीछे=peeche पीठ=peeth रीढ़=reedh ढीला=dheela ढीले=dheele ढीली=dheeli वाला=wala ईमानदार=imaandaar दिखता=dikhta धूप=dhoop पूरे=poore पेड़=ped आसमान=aasmaan वज़न=wazan नीचे=neeche सीने=seene सीना=seena आसान=aasaan इंसान=insaan नमस्ते=namaste रोज़=roz गुण=gun थे=the'
EXTRA = dict(x.split('=') for x in EXTRA.split())
WORDS = {'मैं':'main','में':'mein','है':'hai','हैं':'hain','हूँ':'hoon','हो':'ho','कि':'ki','की':'ki','को':'ko','का':'ka','के':'ke','यह':'yeh','वह':'woh','वे':'woh','ये':'yeh',
 'नहीं':'nahi','आँखें':'aankhein','आँख':'aankh','आँखों':'aankhon','साँस':'saans','साँसों':'saanson','साँसें':'saansein','क्या':'kya','क्यों':'kyun','आप':'aap','आपका':'aapka','आपकी':'aapki','आपके':'aapke','आपको':'aapko',
 'और':'aur','या':'ya','पर':'par','से':'se','ने':'ne','भी':'bhi','ही':'hi','तो':'to','न':'na','ना':'na','कुछ':'kuch','बहुत':'bahut','धीरे':'dheere','आ':'aa','एक':'ek','दो':'do','वाला':'wala','वाली':'wali','वाले':'wale',
 'पैर':'pair','पैरों':'pairon','ज़रूरत':'zarurat','ज़रूरी':'zaroori','ज़िंदगी':'zindagi','कमरा':'kamra','कमरे':'kamre','आराम':'aaram','शांत':'shaant','आज':'aaj','आए':'aaye','आएँ':'aayein','जाए':'jaaye','जाएँ':'jaayein',
 'मन':'mann','अंदर':'andar','बाहर':'bahar','यहाँ':'yahan','वहाँ':'wahan','कहाँ':'kahan','जहाँ':'jahan','हाँ':'haan','माँ':'maa','अभी':'abhi','कभी':'kabhi','सभी':'sabhi','लिए':'liye','दीजिए':'dijiye','लीजिए':'lijiye','कीजिए':'kijiye','रहिए':'rahiye','बैठिए':'baithiye',
 'देखिए':'dekhiye','सोचिए':'sochiye','जाइए':'jaaiye','आइए':'aaiye','पूछिए':'poochiye','कहिए':'kahiye','खोलिए':'kholiye','वक़्त':'waqt','ख़याल':'khayal','सुकून':'sukoon','रूप':'roop','दूर':'door','पूरा':'poora','पूरी':'poori','ऊपर':'upar','नीचे':'neeche','ठीक':'theek','चीज़':'cheez','चीज़ें':'cheezein','चीज़ों':'cheezon','सिर्फ़':'sirf','महसूस':'mehsoos','दिखाई':'dikhai','कोई':'koi','हाथ':'haath','हाथों':'haathon','पास':'paas','गाल':'gaal','माथा':'maatha','माथे':'maathe','बात':'baat','बातें':'baatein','नाक':'naak','साथ':'saath','शाम':'shaam','याद':'yaad','बाद':'baad','काफ़ी':'kaafi','हुआ':'hua','हुई':'hui','हुए':'hue','आप':'aap','रात':'raat','काम':'kaam','साफ़':'saaf','भार':'bhaar','पानी':'paani','आवाज़':'awaaz','आवाज़ें':'awaazein','रास्ता':'raasta','रास्ते':'raaste','दरवाज़ा':'darwaza','दरवाज़े':'darwaaze','जवाब':'jawaab','सवाल':'sawaal','सवालों':'sawaalon','वापस':'wapas','वज़न':'wazan','महक':'mehak','पहले':'pehle','पहली':'pehli','पहला':'pehla','रहने':'rehne','रहा':'raha','रही':'rahi','रहे':'rahe','रहें':'rahein','कहीं':'kahin','यहीं':'yahin','वहीं':'wahin','शहर':'shehar','बहने':'behne','ठहर':'thehar','ठहराव':'thehraav','पहाड़ी':'pahaadi','सहारा':'sahaara'}
def cons(w):
    """Split a word into [consonant, vowel, nasal] syllables; vowel None means inherent 'a'."""
    out = []; i = 0
    while i < len(w):
        ch = w[i]; i += 1
        if ch in C:
            c = C[ch]
            if i < len(w) and w[i] == '़': c = NUKTA.get(ch, c); i += 1
            v = None
            if i < len(w) and w[i] in M: v = M[w[i]]; i += 1
            elif i < len(w) and w[i] == '्': v = ''; i += 1
            out.append([c, v, ''])
        elif ch in V: out.append(['', V[ch], ''])
        elif ch in 'ंँ':
            if out: out[-1][2] = 'm' if i < len(w) and w[i] in 'पफबभम' else 'n'
        elif ch == 'ः' and out: out[-1][2] = 'h'
    return out
def word(w):
    if w in EXTRA: return EXTRA[w]
    if w in WORDS: return WORDS[w]
    s = cons(w)
    n = len(s)
    voiced = lambda k: s[k][1] is None or s[k][1] != ''
    # schwa deletion, right to left: final 'a' is silent; a medial one drops between two voiced syllables
    for k in range(n - 1, 0, -1):
        c, v, nas = s[k]
        if not c or v is not None or nas: continue
        if k == n - 1:
            if s[k-1][1] != '' or c in ('y',): s[k][1] = ''
        elif s[k-1][1] != '' and s[k+1][0] and (s[k+1][1] is None and k + 1 < n - 1 or (s[k+1][1] not in (None, ''))):
            s[k][1] = ''
    res = ''
    for k, (c, v, nas) in enumerate(s):
        v = 'a' if v is None else v
        if k == n - 1 and c == '' and v == 'e' and k: v = 'ye'
        res += c + v + nas
    return res
def roman(text):
    t = re.sub(r'[\u0900-\u0963\u0971-\u097F]+', lambda m: word(m[0]), text).replace('।', '.')
    return re.sub(r'(^|[.?!]\s+)([a-z])', lambda m: m[1] + m[2].upper(), t)
