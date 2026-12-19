'use client'

export default function RecordDialog({dialog, onResolve}) {
  if (!dialog) return null

  const button = {
    flex:1,
    padding:12,
    fontSize:13,
    fontWeight:700,
    border:'1px solid #d6bd8c',
    borderRadius:8,
    background:'#fffaf0',
    color:'#33271b'
  }

  return (
    <div role="alertdialog" aria-modal="true"
      style={{
        position:'fixed',
        inset:0,
        zIndex:2147483647,
        background:'rgba(0,0,0,.7)',
        display:'flex',
        alignItems:'center',
        justifyContent:'center',
        padding:20
      }}>
      <div style={{
        width:'100%',
        maxWidth:300,
        boxSizing:'border-box',
        background:'#f8f1e3',
        color:'#33271b',
        border:'2px solid #c6a15d',
        borderRadius:16,
        padding:20,
        textAlign:'center',
        wordBreak:'keep-all'
      }}>
        <h2 style={{fontSize:16,lineHeight:1.5,margin:'0 0 14px'}}>
          {dialog.title}
        </h2>

        {dialog.loading && (
          <>
            <style>{`
              @keyframes cineclueRecordSpin {
                to { transform: rotate(360deg); }
              }
            `}</style>
            <div role="status" aria-label="처리 중" style={{
              width:30,
              height:30,
              margin:'20px auto',
              border:'3px solid #e4d5b9',
              borderTopColor:'#a77920',
              borderRadius:'50%',
              animation:'cineclueRecordSpin .8s linear infinite'
            }}/>
          </>
        )}

        {dialog.profile && (
          <div style={{
            background:'#fffaf0',
            border:'1px solid #d6bd8c',
            borderRadius:8,
            padding:12,
            fontSize:13,
            lineHeight:1.8
          }}>
            <strong>{dialog.profile.nickname}</strong>
            <br/>
            {Number(dialog.profile.score).toLocaleString('ko-KR')}점
          </div>
        )}

        <p style={{
          fontSize:12,
          lineHeight:1.6,
          whiteSpace:'pre-line',
          margin:'14px 0'
        }}>
          {dialog.message}
        </p>

        {!dialog.loading && (
        <div style={{display:'flex',gap:8}}>
          {dialog.confirm && (
            <button style={button} onClick={()=>onResolve(false)}>
              취소
            </button>
          )}
          <button
            style={{...button,background:'#a77920',color:'#fff'}}
            onClick={()=>onResolve(true)}>
            {dialog.confirmLabel || (dialog.confirm ? '불러오기' : '확인')}
          </button>
        </div>
        )}
      </div>
    </div>
  )
}
