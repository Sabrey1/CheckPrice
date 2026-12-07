import{B as O,s as M,f as q,m as R,c as b,o as p,r as d,a as A,b as K,d as I,e as w,g as i,h as g,i as T,t as P,w as $,j as m,F as J,u as L,k as G,l as z}from"./index-D9FnwXmL.js";var Q=`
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
`,W={root:function(e){var r=e.instance,a=e.props;return["p-textarea p-component",{"p-filled":r.$filled,"p-textarea-resizable ":a.autoResize,"p-textarea-sm p-inputfield-sm":a.size==="small","p-textarea-lg p-inputfield-lg":a.size==="large","p-invalid":r.$invalid,"p-variant-filled":r.$variant==="filled","p-textarea-fluid":r.$fluid}]}},X=O.extend({name:"textarea",style:Q,classes:W}),Y={name:"BaseTextarea",extends:M,props:{autoResize:Boolean},style:X,provide:function(){return{$pcTextarea:this,$parentInstance:this}}};function h(t){"@babel/helpers - typeof";return h=typeof Symbol=="function"&&typeof Symbol.iterator=="symbol"?function(e){return typeof e}:function(e){return e&&typeof Symbol=="function"&&e.constructor===Symbol&&e!==Symbol.prototype?"symbol":typeof e},h(t)}function Z(t,e,r){return(e=ee(e))in t?Object.defineProperty(t,e,{value:r,enumerable:!0,configurable:!0,writable:!0}):t[e]=r,t}function ee(t){var e=te(t,"string");return h(e)=="symbol"?e:e+""}function te(t,e){if(h(t)!="object"||!t)return t;var r=t[Symbol.toPrimitive];if(r!==void 0){var a=r.call(t,e);if(h(a)!="object")return a;throw new TypeError("@@toPrimitive must return a primitive value.")}return(e==="string"?String:Number)(t)}var D={name:"Textarea",extends:Y,inheritAttrs:!1,observer:null,mounted:function(){var e=this;this.autoResize&&(this.observer=new ResizeObserver(function(){requestAnimationFrame(function(){e.resize()})}),this.observer.observe(this.$el))},updated:function(){this.autoResize&&this.resize()},beforeUnmount:function(){this.observer&&this.observer.disconnect()},methods:{resize:function(){if(this.$el.offsetParent){var e=this.$el.style.height,r=parseInt(e)||0,a=this.$el.scrollHeight,u=!r||a>r,o=r&&a<r;o?(this.$el.style.height="auto",this.$el.style.height="".concat(this.$el.scrollHeight,"px")):u&&(this.$el.style.height="".concat(a,"px"))}},onInput:function(e){this.autoResize&&this.resize(),this.writeValue(e.target.value,e)}},computed:{attrs:function(){return R(this.ptmi("root",{context:{filled:this.$filled,disabled:this.disabled}}),this.formField)},dataP:function(){return q(Z({invalid:this.$invalid,fluid:this.$fluid,filled:this.$variant==="filled"},this.size,this.size))}}},ae=["value","name","disabled","aria-invalid","data-p"];function ne(t,e,r,a,u,o){return p(),b("textarea",R({class:t.cx("root"),value:t.d_value,name:t.name,disabled:t.disabled,"aria-invalid":t.invalid||void 0,"data-p":o.dataP,onInput:e[0]||(e[0]=function(){return o.onInput&&o.onInput.apply(o,arguments)})},o.attrs),null,16,ae)}D.render=ne;const re={class:"p-3"},oe={key:1,role:"alert"},le={class:"flex gap-2"},ie={key:0},se={key:2,role:"alert"},de={class:"flex gap-2 justify-content-end mt-2"},_="api/customer",pe={__name:"CustomerList",setup(t){const e=JSON.parse(localStorage.getItem("user")||"null")?.role_name==="admin",r=d([]),a=d({}),u=d(null),o=d(!1),c=d(!1),S=d(!1),f=d(!1),x=d(""),y=d(""),E=A(()=>c.value?"លុបអតិថិជន":u.value?"កែប្រែអតិថិជន":"បន្ថែមអតិថិជន");async function V(){S.value=!0,y.value="";try{const l=await z.get(_);r.value=l.data.data}catch(l){y.value=l.response?.data?.message||"មិនអាចទាញយកបញ្ជីអតិថិជនបានទេ"}finally{S.value=!1}}function C(l){u.value=l?.id??null,a.value={name:l?.name??"",phone:l?.phone??"",description:l?.description??""},c.value=!1,x.value="",o.value=!0}function N(l){C(l),c.value=!0}async function U(){if(!(f.value||!e)){f.value=!0,x.value="";try{c.value?await z.delete(_+"/"+u.value):u.value?await z.put(_+"/"+u.value,a.value):await z.post(_,a.value),o.value=!1,await V()}catch(l){x.value=l.response?.data?.message||"ប្រតិបត្តិការបរាជ័យ សូមព្យាយាមម្តងទៀត"}finally{f.value=!1}}}return K(V),(l,n)=>{const v=g("Button"),k=g("Column"),j=g("DataTable"),B=g("InputText"),F=g("Dialog");return p(),b("section",re,[e?(p(),I(v,{key:0,label:"បន្ថែមអតិថិជន",icon:"pi pi-plus",class:"mb-3",onClick:n[0]||(n[0]=s=>C())})):w("",!0),y.value?(p(),b("p",oe,[T(P(y.value)+" ",1),i(v,{label:"ព្យាយាមម្តងទៀត",text:"",onClick:V})])):w("",!0),i(j,{value:r.value,loading:S.value,dataKey:"id",stripedRows:""},{empty:$(()=>[...n[6]||(n[6]=[T("គ្មានទិន្នន័យអតិថិជន",-1)])]),default:$(()=>[i(k,{field:"name",header:"ឈ្មោះ"}),i(k,{field:"phone",header:"លេខទូរស័ព្ទ"}),i(k,{field:"description",header:"ការពិពណ៌នា"}),e?(p(),I(k,{key:0,header:"សកម្មភាព"},{body:$(({data:s})=>[m("div",le,[i(v,{label:"កែប្រែ",icon:"pi pi-pencil",onClick:H=>C(s)},null,8,["onClick"]),i(v,{label:"លុប",icon:"pi pi-trash",severity:"danger",onClick:H=>N(s)},null,8,["onClick"])])]),_:1})):w("",!0)]),_:1},8,["value","loading"]),i(F,{visible:o.value,"onUpdate:visible":n[5]||(n[5]=s=>o.value=s),modal:"",closable:!f.value,closeOnEscape:!f.value,header:E.value,style:{width:"28rem","max-width":"95vw"}},{default:$(()=>[m("form",{class:"flex flex-column gap-2",onSubmit:G(U,["prevent"])},[c.value?(p(),b("p",ie,"លុបអតិថិជន "+P(a.value.name)+"?",1)):(p(),b(J,{key:1},[n[7]||(n[7]=m("label",{for:"customer-name"},"ឈ្មោះ",-1)),i(B,{id:"customer-name",modelValue:a.value.name,"onUpdate:modelValue":n[1]||(n[1]=s=>a.value.name=s),modelModifiers:{trim:!0},required:"",maxlength:"100"},null,8,["modelValue"]),n[8]||(n[8]=m("label",{for:"customer-phone"},"លេខទូរស័ព្ទ",-1)),i(B,{id:"customer-phone",type:"tel",modelValue:a.value.phone,"onUpdate:modelValue":n[2]||(n[2]=s=>a.value.phone=s),modelModifiers:{trim:!0},required:"",maxlength:"30"},null,8,["modelValue"]),n[9]||(n[9]=m("label",{for:"customer-description"},"ការពិពណ៌នា",-1)),i(L(D),{id:"customer-description",modelValue:a.value.description,"onUpdate:modelValue":n[3]||(n[3]=s=>a.value.description=s),rows:"3",maxlength:"2000"},null,8,["modelValue"])],64)),x.value?(p(),b("p",se,P(x.value),1)):w("",!0),m("div",de,[i(v,{type:"button",label:"បោះបង់",severity:"secondary",disabled:f.value,onClick:n[4]||(n[4]=s=>o.value=!1)},null,8,["disabled"]),i(v,{type:"submit",label:c.value?"លុប":"រក្សាទុក",severity:c.value?"danger":"primary",loading:f.value},null,8,["label","severity","loading"])])],32)]),_:1},8,["visible","closable","closeOnEscape","header"])])}}};export{pe as default};
