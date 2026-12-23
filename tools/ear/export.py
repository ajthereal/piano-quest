# learns the final rule from all recordings and writes it into the game: js/audio/ear-data.js
import sys; sys.argv=['x']
exec(open('learn.py').read().split("if __name__=='__main__':")[0])
mk=lambda:HistGradientBoostingClassifier(max_depth=4,max_iter=90,learning_rate=.1,l2_regularization=10,min_samples_leaf=80,random_state=1)
import os
if os.environ.get('CV'): cv(mk,XX,'trees 90x4')
m=mk(); m.fit(tr0[XX],tr0.lab); base=float(np.ravel(m._baseline_prediction)[0]); T=[]
for (t,) in m._predictors:
    out=[]
    for n in t.nodes: out+= [-1,round(float(n['value']),4)] if n['is_leaf'] else [int(n['feature_idx']),round(float(n['num_threshold']),3),int(n['left']),int(n['right'])]
    # from node numbers to places in the flat list
    pos=[];k=0
    for n in t.nodes: pos.append(k); k+=2 if n['is_leaf'] else 4
    flat=[];
    for n in t.nodes: flat+= [-1,round(float(n['value']),4)] if n['is_leaf'] else [int(n['feature_idx']),round(float(n['num_threshold']),3),pos[int(n['left'])],pos[int(n['right'])]]
    T.append(flat)
js="/* ==== EAR DATA: what a struck piano key looks like, learned from "+str(len(M))+" recordings: six pianos, soft and loud, some out of tune, dry and echoing rooms,\n   good and poor microphones, the band in the background, right keys and wrong keys. "+str(len(T))+" small yes/no trees over the numbers of Ear.feat.\n   Made by a tool, not by hand. A tree is a flat list: [number, limit, where to go if not above it, where to go if above it] or [-1, answer] ==== */\nconst EAR_DATA = "+json.dumps(dict(base=round(base,4),trees=T),separators=(',',':'))+";\nif (typeof module !== 'undefined') module.exports = EAR_DATA;\n"
open('../../js/audio/ear-data.js','w').write(js); print(len(js)//1024,'KB',len(T),'trees',XX)
# a few rows to check the game's own copy against
r=tr0.sample(300,random_state=2); json.dump([[r[XX].values.tolist(),m.predict_proba(r[XX])[:,1].tolist()]],open('check_rows.json','w'))
