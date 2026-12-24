# Packs a small offline copy of the map (OpenFreeMap / OpenStreetMap, ODbL) into phone\world.json (small, loads first) and phone\detail.json:
# the whole world to zoom 4, Bulgaria to zoom 9. Run once; the map rarely changes.
Add-Type -AssemblyName System.Net.Http
[Net.ServicePointManager]::SecurityProtocol = 'Tls12'
[Net.ServicePointManager]::DefaultConnectionLimit = 12
Add-Type -ReferencedAssemblies System.Net.Http, System.Core -TypeDefinition @'
using System; using System.IO; using System.Text; using System.Linq; using System.Collections.Generic; using System.IO.Compression; using System.Net.Http; using System.Threading.Tasks;
public static class MapPack {
  class R { public byte[] b; public int p, e; public R(byte[] x,int s,int n){b=x;p=s;e=s+n;} public bool More{get{return p<e;}}
    public ulong V(){ ulong r=0; int s=0; while(true){ byte c=b[p++]; r|=(ulong)(c&127)<<s; if(c<128) return r; s+=7; } }
    public byte[] B(){ int n=(int)V(); var o=new byte[n]; Buffer.BlockCopy(b,p,o,0,n); p+=n; return o; }
    public void Skip(int w){ if(w==0)V(); else if(w==1)p+=8; else if(w==2){int n=(int)V();p+=n;} else p+=4; } }
  static void W(MemoryStream m, ulong v){ while(v>127){ m.WriteByte((byte)(v&127|128)); v>>=7; } m.WriteByte((byte)v); }
  static void WB(MemoryStream m,int f,byte[] d){ W(m,(ulong)(f<<3|2)); W(m,(ulong)d.Length); m.Write(d,0,d.Length); }
  static HashSet<string> names=new HashSet<string>{"name","name:bg","name_en","name:latin"};
  static bool Keep(string k){ return names.Contains(k)||!k.StartsWith("name"); }
  static string Val(byte[] v){ var r=new R(v,0,v.Length); int k=(int)r.V(); if(k>>3==1) return Encoding.UTF8.GetString(r.B()); if(k==32||k==40) return r.V().ToString(); if(k==48){ ulong z=r.V(); return ((long)(z>>1)^-(long)(z&1)).ToString(); } return ""; }
  // World tiles: only country borders, countries and the biggest cities
  static bool Useful(string layer, byte[] f, List<string> keys, List<byte[]> vals){
    if(layer!="boundary"&&layer!="place") return true; var d=new Dictionary<string,string>(); var r=new R(f,0,f.Length);
    while(r.More){ int k=(int)r.V(); if(k>>3==2){ var b=r.B(); var t=new R(b,0,b.Length); while(t.More){ var a=keys[(int)t.V()]; d[a]=Val(vals[(int)t.V()]); } } else r.Skip(k&7); }
    string c,n; if(layer=="boundary") return d.TryGetValue("admin_level",out c)&&c=="2"&&!(d.TryGetValue("maritime",out n)&&n=="1");
    d.TryGetValue("class",out c); int q; return c=="country"||(c=="city"&&d.TryGetValue("rank",out n)&&int.TryParse(n,out q)&&q<=4); }
  // Keeps only the wanted layers and drops the names in dozens of other languages
  public static byte[] Slim(byte[] tile, HashSet<string> want, bool world){
    var o=new MemoryStream(); var r=new R(tile,0,tile.Length);
    while(r.More){ int t=(int)r.V(); if(t!=26){ r.Skip(t&7); continue; } var layer=r.B(); var l=new R(layer,0,layer.Length);
      string name=""; var feats=new List<byte[]>(); var keys=new List<string>(); var vals=new List<byte[]>(); ulong ext=4096, ver=2;
      while(l.More){ int k=(int)l.V(); switch(k>>3){ case 1:name=Encoding.UTF8.GetString(l.B());break; case 2:feats.Add(l.B());break; case 3:keys.Add(Encoding.UTF8.GetString(l.B()));break; case 4:vals.Add(l.B());break; case 5:ext=l.V();break; case 15:ver=l.V();break; default:l.Skip(k&7);break; } }
      if(!want.Contains(name)) continue;
      var km=new Dictionary<int,int>(); var vm=new Dictionary<int,int>(); var nk=new List<string>(); var nv=new List<byte[]>(); var m=new MemoryStream(); WB(m,1,Encoding.UTF8.GetBytes(name));
      foreach(var f in feats){ if(world&&!Useful(name,f,keys,vals)) continue; var fr=new R(f,0,f.Length); var g=new MemoryStream();
        while(fr.More){ int k=(int)fr.V(); int w=k&7;
          if(k>>3==2){ var tb=fr.B(); var tr=new R(tb,0,tb.Length); var tm=new MemoryStream();
            while(tr.More){ int a=(int)tr.V(), b=(int)tr.V(); if(!Keep(keys[a])) continue; int x,y; if(!km.TryGetValue(a,out x)){x=nk.Count;km[a]=x;nk.Add(keys[a]);} if(!vm.TryGetValue(b,out y)){y=nv.Count;vm[b]=y;nv.Add(vals[b]);} W(tm,(ulong)x); W(tm,(ulong)y); }
            WB(g,2,tm.ToArray()); }
          else if(w==2) WB(g,k>>3,fr.B()); else if(w==0){ ulong v=fr.V(); if(k>>3!=1){ W(g,(ulong)k); W(g,v); } } else fr.Skip(w); }
        WB(m,2,g.ToArray()); }
      foreach(var k in nk) WB(m,3,Encoding.UTF8.GetBytes(k)); foreach(var v in nv) WB(m,4,v);
      W(m,5<<3); W(m,ext); W(m,15<<3); W(m,ver); WB(o,3,m.ToArray()); }
    return o.ToArray(); }
  static int X(double lon,int z){ return (int)Math.Floor((lon+180)/360*(1<<z)); }
  static int Y(double lat,int z){ double a=lat*Math.PI/180; return (int)Math.Floor((1-Math.Log(Math.Tan(a)+1/Math.Cos(a))/Math.PI)/2*(1<<z)); }
  static byte[] Unzip(byte[] d){ if(d.Length>2&&d[0]==31&&d[1]==139){ var o=new MemoryStream(); using(var g=new GZipStream(new MemoryStream(d),CompressionMode.Decompress)) g.CopyTo(o); return o.ToArray(); } return d; }
  public static string Run(string tiles,string glyphs,string style,string outp){
    var h=new HttpClient(); h.Timeout=TimeSpan.FromSeconds(60); h.DefaultRequestHeaders.TryAddWithoutValidation("User-Agent","Mozilla/5.0 (compatible; MapSnapshot/1.0)");
    var world=new HashSet<string>{"water","boundary","place","water_name"}; var bg=new HashSet<string>{"water","boundary","place","water_name","waterway","transportation","mountain_peak"};
    var jobs=new List<Tuple<string,string,HashSet<string>>>();
    for(int z=0;z<=4;z++) for(int x=0;x<1<<z;x++) for(int y=0;y<1<<z;y++) jobs.Add(Tuple.Create(z+"/"+x+"/"+y,"",world));
    for(int z=5;z<=9;z++) for(int x=X(22.3,z);x<=X(28.7,z);x++) for(int y=Y(44.3,z);y<=Y(41.2,z);y++) jobs.Add(Tuple.Create(z+"/"+x+"/"+y,"",bg));
    foreach(var f in new[]{"Noto Sans Regular","Noto Sans Bold"}) foreach(var r in new[]{"0-255","256-511","1024-1279","8192-8447"}) jobs.Add(Tuple.Create(f+"/"+r,glyphs.Replace("{fontstack}",Uri.EscapeDataString(f)).Replace("{range}",r),(HashSet<string>)null));
    var res=new byte[jobs.Count][]; int next=-1;
    Task.WaitAll(Enumerable.Range(0,8).Select(_=>Task.Run(()=>{ int i; while((i=System.Threading.Interlocked.Increment(ref next))<jobs.Count){ var j=jobs[i]; var p=j.Item1.Split('/');
      string u=j.Item2!=""?j.Item2:tiles.Replace("{z}",p[0]).Replace("{x}",p[1]).Replace("{y}",p[2]);
      for(int t=0;;t++){ try{ var d=Unzip(h.GetByteArrayAsync(u).Result); res[i]=j.Item3==null?d:Slim(d,j.Item3,j.Item3==world); break; }catch(Exception){ if(t==3) throw; System.Threading.Thread.Sleep(800); } } } })).ToArray());
    string rep="";
    foreach(var part in new[]{"world","detail"}){ var blob=new MemoryStream(); var ix=new StringBuilder();
      for(int i=0;i<jobs.Count;i++){ bool first=jobs[i].Item3==null||jobs[i].Item1[0]<'4'; if(first!=(part=="world")) continue;
        if(ix.Length>0)ix.Append(",\n"); ix.Append("\""+jobs[i].Item1+"\":["+blob.Length+","+res[i].Length+"]"); blob.Write(res[i],0,res[i].Length); }
      var z2=new MemoryStream(); using(var g=new GZipStream(z2,CompressionLevel.Optimal,true)){ var a=blob.ToArray(); g.Write(a,0,a.Length); }
      string file=Path.Combine(outp,part+".json"); File.WriteAllText(file,"{"+(part=="world"?"\"style\":"+style+",\n":"")+"\"index\":{"+ix+"},\n\"data\":\""+Convert.ToBase64String(z2.ToArray())+"\"}",new UTF8Encoding(false));
      rep+=part+": raw="+blob.Length+" file="+new FileInfo(file).Length+"\n"; }
    return rep;
  }
}
'@
$style = (Invoke-WebRequest 'https://tiles.openfreemap.org/styles/dark' -UseBasicParsing).Content
$j = $style | ConvertFrom-Json
$tiles = ((Invoke-WebRequest $j.sources.openmaptiles.url -UseBasicParsing).Content | ConvertFrom-Json).tiles[0]
New-Item -ItemType Directory -Force "$PSScriptRoot\phone" | Out-Null
[MapPack]::Run($tiles, $j.glyphs, $style, "$PSScriptRoot\phone")
