import React,{useState} from 'react';
import {Pressable,Text,View} from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import {C,s} from './styles';
import {CANTONS} from './api';
export type IconName=React.ComponentProps<typeof Ionicons>['name'];
export function Icon({name,size=22,color=C.navy}:{name:IconName;size?:number;color?:string}){return <Ionicons name={name} size={size} color={color} accessible={false} aria-hidden={true} importantForAccessibility="no-hide-descendants"/>;}
export function Button({label,onPress,secondary=false,disabled=false,icon}:{label:string;onPress:()=>void;secondary?:boolean;disabled?:boolean;icon?:IconName}){
 return <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{disabled}} disabled={disabled} onPress={onPress} style={({pressed})=>[s.button,secondary&&s.secondary,disabled&&s.disabled,pressed&&s.pressed]}>{icon&&<Icon name={icon} size={19}/>}<Text style={s.buttonText}>{label}</Text></Pressable>;
}
export function Choice({label,selected,onPress}:{label:string;selected:boolean;onPress:()=>void}){return <Pressable accessibilityRole="button" accessibilityState={{selected}} aria-pressed={selected} onPress={onPress} style={[s.chip,selected&&s.selectedChip]}><Text style={[s.chipText,selected&&s.selectedText]}>{label}</Text></Pressable>;}
export function Notice({children,dark=false}:{children:React.ReactNode;dark?:boolean}){return <View style={[s.notice,dark&&s.dark]}><Icon name={dark?'people-outline':'information-circle-outline'} color={dark?C.yellow:C.amber}/><Text style={[s.noticeText,dark&&{color:C.white}]}>{children}</Text></View>;}
export function CantonPicker({value,onChange,emptyLabel}:{value:string;onChange:(v:string)=>void;emptyLabel:string}){
 const [expanded,setExpanded]=useState(false);
 function select(v:string){onChange(v);setExpanded(false);}
 return <View style={{gap:8}}><Pressable accessibilityRole="button" accessibilityLabel={value||emptyLabel} accessibilityState={{expanded}} aria-expanded={expanded} onPress={()=>setExpanded(!expanded)} style={[s.input,s.row]}><Text style={s.chipText}>{value||emptyLabel}</Text><Icon name={expanded?'chevron-up':'chevron-down'} size={18}/></Pressable>{expanded&&<View style={s.wrap}><Choice label={emptyLabel} selected={!value} onPress={()=>select('')}/>{CANTONS.map(c=><Choice key={c} label={c} selected={value===c} onPress={()=>select(value===c?'':c)}/>)}</View>}</View>;
}
