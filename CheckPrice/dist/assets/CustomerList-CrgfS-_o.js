import{B as J,v as G,x as Q,y as F,c as u,o as d,_ as W,l as X,e as p,f as Y,m as Z,h as U,i as C,j as s,g as _,d as R,t as k,w as m,b as B,a as c,z as ee,F as j,k as te,n as ae,p as ne,q as I}from"./index-B6JO3g58.js";var re=`
    .p-textarea {
        font-family: inherit;
        font-feature-settings: inherit;
        font-size: 1rem;
        color: dt('textarea.color');
        background: dt('textarea.background');
        padding-block: dt('textarea.padding.y');
        padding-inline: dt('textarea.padding.x');
        border: 1px solid dt('textarea.border.color');
        transition:
            background dt('textarea.transition.duration'),
            color dt('textarea.transition.duration'),
            border-color dt('textarea.transition.duration'),
            outline-color dt('textarea.transition.duration'),
            box-shadow dt('textarea.transition.duration');
        appearance: none;
        border-radius: dt('textarea.border.radius');
        outline-color: transparent;
        box-shadow: dt('textarea.shadow');
    }

    .p-textarea:enabled:hover {
        border-color: dt('textarea.hover.border.color');
    }

    .p-textarea:enabled:focus {
        border-color: dt('textarea.focus.border.color');
        box-shadow: dt('textarea.focus.ring.shadow');
        outline: dt('textarea.focus.ring.width') dt('textarea.focus.ring.style') dt('textarea.focus.ring.color');
        outline-offset: dt('textarea.focus.ring.offset');
    }

    .p-textarea.p-invalid {
        border-color: dt('textarea.invalid.border.color');
    }

    .p-textarea.p-variant-filled {
        background: dt('textarea.filled.background');
    }

    .p-textarea.p-variant-filled:enabled:hover {
        background: dt('textarea.filled.hover.background');
    }

    .p-textarea.p-variant-filled:enabled:focus {
        background: dt('textarea.filled.focus.background');
    }

    .p-textarea:disabled {
        opacity: 1;
        background: dt('textarea.disabled.background');
        color: dt('textarea.disabled.color');
    }

    .p-textarea::placeholder {
        color: dt('textarea.placeholder.color');
    }

    .p-textarea.p-invalid::placeholder {
        color: dt('textarea.invalid.placeholder.color');
    }

    .p-textarea-fluid {
        width: 100%;
    }

    .p-textarea-resizable {
        overflow: hidden;
        resize: none;
    }

    .p-textarea-sm {
        font-size: dt('textarea.sm.font.size');
        padding-block: dt('textarea.sm.padding.y');
        padding-inline: dt('textarea.sm.padding.x');
    }

    .p-textarea-lg {
        font-size: dt('textarea.lg.font.size');
        padding-block: dt('textarea.lg.padding.y');
        padding-inline: dt('textarea.lg.padding.x');
    }
`,oe={root:function(e){var a=e.instance,o=e.props;return["p-textarea p-component",{"p-filled":a.$filled,"p-textarea-resizable ":o.autoResize,"p-textarea-sm p-inputfield-sm":o.size==="small","p-textarea-lg p-inputfield-lg":o.size==="large","p-invalid":a.$invalid,"p-variant-filled":a.$variant==="filled","p-textarea-fluid":a.$fluid}]}},ie=J.extend({name:"textarea",style:re,classes:oe}),le={name:"BaseTextarea",extends:G,props:{autoResize:Boolean},style:ie,provide:function(){return{$pcTextarea:this,$parentInstance:this}}};function w(t){"@babel/helpers - typeof";return w=typeof Symbol=="function"&&typeof Symbol.iterator=="symbol"?function(e){return typeof e}:function(e){return e&&typeof Symbol=="function"&&e.constructor===Symbol&&e!==Symbol.prototype?"symbol":typeof e},w(t)}function se(t,e,a){return(e=de(e))in t?Object.defineProperty(t,e,{value:a,enumerable:!0,configurable:!0,writable:!0}):t[e]=a,t}function de(t){var e=ue(t,"string");return w(e)=="symbol"?e:e+""}function ue(t,e){if(w(t)!="object"||!t)return t;var a=t[Symbol.toPrimitive];if(a!==void 0){var o=a.call(t,e);if(w(o)!="object")return o;throw new TypeError("@@toPrimitive must return a primitive value.")}return(e==="string"?String:Number)(t)}var H={name:"Textarea",extends:le,inheritAttrs:!1,observer:null,mounted:function(){var e=this;this.autoResize&&(this.observer=new ResizeObserver(function(){requestAnimationFrame(function(){e.resize()})}),this.observer.observe(this.$el))},updated:function(){this.autoResize&&this.resize()},beforeUnmount:function(){this.observer&&this.observer.disconnect()},methods:{resize:function(){if(this.$el.offsetParent){var e=this.$el.style.height,a=parseInt(e)||0,o=this.$el.scrollHeight,b=!a||o>a,r=a&&o<a;r?(this.$el.style.height="auto",this.$el.style.height="".concat(this.$el.scrollHeight,"px")):b&&(this.$el.style.height="".concat(o,"px"))}},onInput:function(e){this.autoResize&&this.resize(),this.writeValue(e.target.value,e)}},computed:{attrs:function(){return F(this.ptmi("root",{context:{filled:this.$filled,disabled:this.disabled}}),this.formField)},dataP:function(){return Q(se({invalid:this.$invalid,fluid:this.$fluid,filled:this.$variant==="filled"},this.size,this.size))}}},pe=["value","name","disabled","aria-invalid","data-p"];function ce(t,e,a,o,b,r){return d(),u("textarea",F({class:t.cx("root"),value:t.d_value,name:t.name,disabled:t.disabled,"aria-invalid":t.invalid||void 0,"data-p":r.dataP,onInput:e[0]||(e[0]=function(){return r.onInput&&r.onInput.apply(r,arguments)})},r.attrs),null,16,pe)}H.render=ce;const fe={class:"p-3"},ve={key:1,role:"alert"},me={class:"flex gap-2"},be={key:0,class:"description-table","aria-label":"ការពិពណ៌នា"},he={key:1},xe={key:0},ge={key:2,role:"alert"},ye={class:"flex gap-2 justify-content-end mt-2"},P="api/customer",_e={__name:"CustomerList",setup(t){const{isMobile:e}=X(),a=JSON.parse(localStorage.getItem("user")||"null"),o=a?.role_name==="admin",b=p([]),r=p({}),h=p(null),x=p(!1),f=p(!1),T=p(!1),v=p(!1),g=p(""),$=p(""),M=Y(()=>f.value?"លុបអតិថិជន":h.value?"កែប្រែអតិថិជន":"បន្ថែមអតិថិជន");async function D(){T.value=!0,$.value="";try{const i=await I.get(P,{params:{branch_id:a?.branch_id}});b.value=i.data.data}catch(i){$.value=i.response?.data?.message||"មិនអាចទាញយកបញ្ជីអតិថិជនបានទេ"}finally{T.value=!1}}function E(i){h.value=i?.id??null,r.value={name:i?.name??"",phone:i?.phone??"",description:i?.description??""},f.value=!1,g.value="",x.value=!0}function O(i){E(i),f.value=!0}async function q(){if(!(v.value||!o)){v.value=!0,g.value="";try{f.value?await I.delete(P+"/"+h.value):h.value?await I.put(P+"/"+h.value,r.value):await I.post(P,r.value),x.value=!1,await D()}catch(i){g.value=i.response?.data?.message||"ប្រតិបត្តិការបរាជ័យ សូមព្យាយាមម្តងទៀត"}finally{v.value=!1}}}return Z(D),(i,n)=>{const z=_("Button"),V=_("Column"),L=_("DataTable"),N=_("InputText"),A=_("Dialog");return d(),u("section",fe,[o?(d(),U(z,{key:0,label:"បន្ថែមអតិថិជន",icon:"pi pi-plus",class:"mb-3",onClick:n[0]||(n[0]=l=>E())})):C("",!0),$.value?(d(),u("p",ve,[R(k($.value)+" ",1),s(z,{label:"ព្យាយាមម្តងទៀត",text:"",onClick:D})])):C("",!0),s(L,{class:"responsive-records",value:b.value,loading:T.value,dataKey:"id",stripedRows:""},{empty:m(()=>[...n[6]||(n[6]=[R("គ្មានទិន្នន័យអតិថិជន",-1)])]),default:m(()=>[s(V,{field:"name",header:"ឈ្មោះ"}),s(V,{field:"phone",header:"លេខទូរស័ព្ទ"}),B(e)?C("",!0):(d(),U(V,{key:0,field:"description",header:"ការពិពណ៌នា"})),s(V,{headerClass:"record-actions",bodyClass:"record-actions",header:B(e)?void 0:"សកម្មភាព"},{body:m(({data:l})=>[c("div",me,[s(ee,{role:l,"stacked-field":"description"},{trigger:m(({open:S})=>[s(ae,{"can-manage":o,"hide-restricted":"",onView:S,onEdit:y=>E(l),onDelete:y=>O(l)},null,8,["onView","onEdit","onDelete"])]),branch_id:m(()=>[R(k(B(a)?.brach_name||"-"),1)]),description:m(({value:S})=>[S?.replace(/[,\s]/g,"")?(d(),u("table",be,[c("tbody",null,[(d(!0),u(j,null,te(S.split(",").map(y=>y.trim()).filter(Boolean),(y,K)=>(d(),u("tr",{key:K},[c("td",null,k(y),1)]))),128))])])):(d(),u("span",he,"-"))]),_:2},1032,["role"])])]),_:1},8,["header"])]),_:1},8,["value","loading"]),s(A,{visible:x.value,"onUpdate:visible":n[5]||(n[5]=l=>x.value=l),modal:"",closable:!v.value,closeOnEscape:!v.value,header:M.value,style:{width:"28rem","max-width":"95vw"}},{default:m(()=>[c("form",{class:"flex flex-column gap-2",onSubmit:ne(q,["prevent"])},[f.value?(d(),u("p",xe,"លុបអតិថិជន "+k(r.value.name)+"?",1)):(d(),u(j,{key:1},[n[7]||(n[7]=c("label",{for:"customer-name"},"ឈ្មោះ",-1)),s(N,{id:"customer-name",modelValue:r.value.name,"onUpdate:modelValue":n[1]||(n[1]=l=>r.value.name=l),modelModifiers:{trim:!0},required:"",maxlength:"100"},null,8,["modelValue"]),n[8]||(n[8]=c("label",{for:"customer-phone"},"លេខទូរស័ព្ទ",-1)),s(N,{id:"customer-phone",type:"tel",modelValue:r.value.phone,"onUpdate:modelValue":n[2]||(n[2]=l=>r.value.phone=l),modelModifiers:{trim:!0},required:"",maxlength:"30"},null,8,["modelValue"]),n[9]||(n[9]=c("label",{for:"customer-description"},"ការពិពណ៌នា",-1)),s(B(H),{id:"customer-description",modelValue:r.value.description,"onUpdate:modelValue":n[3]||(n[3]=l=>r.value.description=l),rows:"3",maxlength:"2000"},null,8,["modelValue"])],64)),g.value?(d(),u("p",ge,k(g.value),1)):C("",!0),c("div",ye,[s(z,{type:"button",label:"បោះបង់",severity:"secondary",disabled:v.value,onClick:n[4]||(n[4]=l=>x.value=!1)},null,8,["disabled"]),s(z,{type:"submit",label:f.value?"លុប":"រក្សាទុក",severity:f.value?"danger":"primary",loading:v.value},null,8,["label","severity","loading"])])],32)]),_:1},8,["visible","closable","closeOnEscape","header"])])}}},we=W(_e,[["__scopeId","data-v-919107ad"]]);export{we as default};
