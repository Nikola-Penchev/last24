param([string]$Geo,[string]$Out)
Add-Type -TypeDefinition @'
using System; using System.IO; using System.Text; using System.Linq; using System.Collections.Generic; using System.Text.RegularExpressions; using System.Globalization;
public static class PB {
  static string[] cy={"\u0430","\u0431","\u0432","\u0433","\u0434","\u0435","\u0436","\u0437","\u0438","\u0439","\u043a","\u043b","\u043c","\u043d","\u043e","\u043f","\u0440","\u0441","\u0442","\u0443","\u0444","\u0445","\u0446","\u0447","\u0448","\u0449","\u044a","\u044c","\u044e","\u044f"};
  static string[] la={"a","b","v","g","d","e","zh","z","i","y","k","l","m","n","o","p","r","s","t","u","f","h","ts","ch","sh","sht","a","y","yu","ya"};
  static string Tr(string s){ var b=new StringBuilder(); foreach(char c in s.ToLowerInvariant()){ int i=Array.IndexOf(cy,c.ToString()); b.Append(i<0?c.ToString():la[i]); } return b.ToString(); }
  static string N(string s){ return Regex.Replace(Tr(s).Normalize(NormalizationForm.FormD),"[^a-z]","").Replace("iya","ia").Replace("ya","ia").Replace("iy","i"); }
  static Regex bgOnly=new Regex("^[\u0410-\u042a\u042c\u042e\u042f\u0430-\u044a\u044c\u044e\u044f \\-.]+$");
  static string F(string v){ return Math.Round(double.Parse(v,CultureInfo.InvariantCulture),3).ToString(CultureInfo.InvariantCulture); }
  public static string Run(string bg,string ct,string outp){
    var o=new StringBuilder("// \u0418\u043c\u0435\u043d\u0430 \u043d\u0430 \u043c\u0435\u0441\u0442\u0430: GeoNames (geonames.org), CC BY 4.0\n"); int miss=0,n=0;
    o.Append("globalThis.PLACES={bg:`");
    var seen=new HashSet<string>();
    foreach(var l in File.ReadLines(bg,Encoding.UTF8)){ var f=l.Split('\t'); string c=f[7],t=null; long pop=long.Parse(f[14]);
      if(Regex.IsMatch(c,"^PPL(|C|A|A2|A3|L|S|F|G)$")) t=(c=="PPLC"||c=="PPLA"||c=="PPLA2"||pop>=3500)?"c":"v";
      else if(c=="PPLX") t="q"; else if(c=="MT"||c=="PK") t="t"; else if(c=="PASS") t="s"; else if(c=="RSV") t="r"; else if(c=="ADM1") t="o";
      if(t==null) continue;
      var alts=f[3].Split(',').Select(a=>a.Trim()).Where(a=>bgOnly.IsMatch(a)).ToList();
      string key=N(f[2]); string name=alts.FirstOrDefault(a=>N(a)==key);
      if(name==null&&t=="o") name=alts.FirstOrDefault(a=>!a.Contains(" "));
      if(name==null&&alts.Count==1) name=alts[0];
      if(name==null){ if(t=="v"||t=="c") miss++; continue; }
      if(t=="o"){ name=Regex.Replace(name,"^\u041e\u0431\u043b\u0430\u0441\u0442 ",""); }
      string k=name+t+F(f[5]).PadRight(5).Substring(0,4)+F(f[4]).PadRight(5).Substring(0,4); if(!seen.Add(k)) continue;
      o.Append(name+"|"+f[2].Replace("Oblast ","").Replace("`","")+"|"+F(f[5])+"|"+F(f[4])+"|"+t+"|"+pop+"|"+f[10]+"\n"); n++; }
    o.Append("`,cities:`"); int m=0; var sum=new Dictionary<string,double[]>();
    foreach(var l in File.ReadLines(ct,Encoding.UTF8)){ var f=l.Split('\t'); if(f[8]=="BG") continue; long pop=long.Parse(f[14]); bool cap=f[7]=="PPLC";
      double la1=double.Parse(f[4],CultureInfo.InvariantCulture),lo1=double.Parse(f[5],CultureInfo.InvariantCulture); double[] s; if(!sum.TryGetValue(f[8],out s)) sum[f[8]]=s=new double[3]; s[0]+=lo1;s[1]+=la1;s[2]++;
      if(!(cap||pop>=120000||(f[7]=="PPLA"&&pop>=60000)||(pop>=20000&&"RS MK RO GR TR".Contains(f[8])))) continue;
      var alts=f[3].Split(',').Select(a=>a.Trim()).Where(a=>bgOnly.IsMatch(a)&&a.Length>2&&char.IsUpper(a[0])).Distinct().Take(5);
      var en=new List<string>{f[1].Replace("`","'")}; if(f[2]!=f[1]) en.Add(f[2].Replace("`","'"));
      o.Append(string.Join(",",en)+"|"+string.Join(",",alts)+"|"+F(f[5])+"|"+F(f[4])+"|"+f[8]+"|"+pop+(cap?"|1":"")+"\n"); m++; }
    o.Append("`,mid:{"+string.Join(",",sum.Select(k=>k.Key+":["+Math.Round(k.Value[0]/k.Value[2],2).ToString(CultureInfo.InvariantCulture)+","+Math.Round(k.Value[1]/k.Value[2],2).ToString(CultureInfo.InvariantCulture)+"]"))+"}};\n");
    File.WriteAllText(outp,o.ToString(),new UTF8Encoding(false)); return "bg="+n+" cities="+m+" noBgName="+miss+" bytes="+new FileInfo(outp).Length;
  }
}
'@
[PB]::Run("$Geo\BG\BG.txt","$Geo\cities15000\cities15000.txt",$Out)
