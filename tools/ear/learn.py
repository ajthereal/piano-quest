import pandas as pd, numpy as np, json, sys
from sklearn.linear_model import LogisticRegression
from sklearn.preprocessing import StandardScaler
from sklearn.pipeline import make_pipeline
from sklearn.ensemble import HistGradientBoostingClassifier
d=pd.concat([pd.read_csv('feat_a.csv'),pd.read_csv('feat_b.csv')]).replace([np.inf,-np.inf],0).fillna(0).reset_index(drop=True); X=list(d.columns[11:])
M={f:json.load(open('mix/'+f+'.meta')) for f in d.f.unique()}
d['src']=d.f.map({f:m['src'] for f,m in M.items()}); d['piano']=d.f.map({f:m['args']['piano'] for f,m in M.items()}); d['two']=(d.iv>0)*1
XX=X+['top','two']; tr0=d[d.lab>=0]
def table(P,nm):
    d['p']=P; g=d.sort_values('dt').groupby(['f','id','j']); d['q']=g.p.rolling(2).min().reset_index(level=[0,1,2],drop=True); e=d.groupby(['f','id','j']).agg(q=('q','max'),right=('right','first'),pos=('age','max'),two=('two','first')); e=e[(e.right==1)==(e.pos>=0)]
    for t,n in ((0,'one'),(1,'two')):
        a=e[(e.right==1)&(e.two==t)].q; b=e[(e.right==0)&(e.two==t)].q; print(f'{nm:22s} {n} ({len(a)}/{len(b)})','  '.join(f'{100*f:.0f}%: {100*(a>=np.quantile(b,1-f)).mean():.1f}' for f in (.3,.25,.2,.15,.1,.07,.05)),'| at .5:',f'{100*(a>=.5).mean():.1f}/{100*(b>=.5).mean():.0f}')
def cv(mk,cols,nm):
    # tested on a piano AND music it never heard
    P=np.zeros(len(d)); rng=np.random.default_rng(1); srcs=np.array(sorted(d.src.unique())); rng.shuffle(srcs); folds=np.array_split(srcs,3)
    for pn in d.piano.unique():
        for fo in folds:
            te=(d.piano==pn)&d.src.isin(fo)
            if not te.any(): continue
            tr=tr0[(tr0.piano!=pn)&~tr0.src.isin(fo)]
            m=mk(); m.fit(tr[cols],tr.lab); P[te.values]=m.predict_proba(d.loc[te,cols])[:,1]
    table(P,nm); return P
if __name__=='__main__':
    print('rows',len(d),d.piano.value_counts().to_dict())
    cv(lambda:HistGradientBoostingClassifier(max_depth=4,max_iter=60,learning_rate=.12,l2_regularization=10,min_samples_leaf=80),XX,'trees 60x4')
    cv(lambda:HistGradientBoostingClassifier(max_depth=5,max_iter=120,learning_rate=.08,l2_regularization=10,min_samples_leaf=80),XX,'trees 120x5')
