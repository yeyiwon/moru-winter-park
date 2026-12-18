export const kerchiefStyles=['cherry','bloom','starry','snow'];
export const collection={
 'hood-cherry':['체리 한 쌍 두건','cherry','#fff0d7','#bd2649'],
 'hood-bloom':['들꽃 두건','bloom','#b65974','#fff1d4'],
 'hood-starry':['별밤 두건','starry','#354379','#ffe4a1'],
 'hood-snow':['첫눈 두건','snow','#548eae','#f5fcff'],
 'hood-kitty':['고양이 모자','kitty','#45445b','#ffdfdc'],
 'hood-bandit':['좀도둑 두건','bandit','#216754','#f3eacc'],
 'hood-milk':['우유 바라클라바','hood','#f3e4cd','#c4a282'],
 'hood-rose':['로즈 바라클라바','hood','#be7180','#ffdde1'],
 'hood-mist':['안개 바라클라바','hood','#688099','#c6daed'],
 'felt-cherry':['체리 베레모','felt','#a32240','#661530'],
 'felt-navy':['남색 베레모','felt','#2e405e','#19223c'],
 'pom-berry':['체리 폼폼','pom','#ae2642','#ffebcd'],
 'pom-ice':['빙하 폼폼','pom','#639aca','#f5f8ff'],
 'pom-pine':['전나무 폼폼','pom','#207263','#fceacc'],
 'felt-cocoa':['코코아 베레모','felt','#804735','#512e26'],
 'felt-lilac':['라일락 베레모','felt','#b997d3','#664971'],
 'wrap-berry':['체리 머플러','wrap','#b02038','#ffe9ba'],
 'wrap-ice':['빙하 머플러','wrap','#6495bf','#e3f4ff'],
 'wrap-cream':['버터 머플러','wrap','#f4d9a8','#b36d40'],
 'velvet-wine':['와인 리본','velvet','#971c3b','#edbd72'],
 'velvet-pine':['전나무 리본','velvet','#15665d','#f9d088']
};
export const winterList=slot=>Object.entries(collection).filter(([,v])=>['pom','felt','hood','kitty','bandit',...kerchiefStyles].includes(v[1])===(slot==='head')).map(([id,[name]])=>[id,name]);
