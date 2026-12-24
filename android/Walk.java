package family.safecircle.companion;
import android.app.*;
import android.os.*;
import android.content.*;
import android.location.*;
import org.json.*;
import java.net.*;
import java.io.*;
import java.util.*;
import java.util.concurrent.*;
public class Walk extends Service implements LocationListener {
 static final String SITE="https://safecircle-codestorm-family.aiagentixz-7026.chatgpt.site";
 static volatile String state="Monitoring off";
 static volatile boolean active=false;
 String token,previous=null;
 boolean outside=false;
 int radius,count=0;
 Location anchor;
 volatile Location latest;
 volatile boolean stopping=false;
 volatile long until;
 NotificationManager alerts;
 LocationManager gps;
 ScheduledExecutorService work=Executors.newSingleThreadScheduledExecutor();
 Queue<JSONObject> queue=new ConcurrentLinkedQueue<>();
 public IBinder onBind(Intent i){return null;}
 public int onStartCommand(Intent i,int flags,int startId){
  if(i==null||"Stop".equals(i.getAction())){stopSelf();return START_NOT_STICKY;}
  if("SOS".equals(i.getAction())){
   if(active)work.execute(()->{try{send(new JSONObject().put("op","sos"));show("SOS accepted by server. Await confirmation.",true);}catch(Exception ex){show("SOS unconfirmed. Call for help directly.",true);}});
   else stopSelf();
   return START_NOT_STICKY;
  }
  if(active)return START_NOT_STICKY;
  token=i.getStringExtra("key");radius=i.getIntExtra("radius",300);
  alerts=getSystemService(NotificationManager.class);
  alerts.createNotificationChannel(new NotificationChannel("walk","Monitoring",NotificationManager.IMPORTANCE_LOW));
  alerts.createNotificationChannel(new NotificationChannel("alerts","Family alerts",NotificationManager.IMPORTANCE_HIGH));
  active=true;until=System.currentTimeMillis()+28800000;
  state="Connecting • waiting for GPS";startForeground(1,notice(state,false));
  gps=getSystemService(LocationManager.class);
  try{gps.requestLocationUpdates(LocationManager.GPS_PROVIDER,10000,0,this);}
  catch(Exception e){end("GPS unavailable");return START_NOT_STICKY;}
  work.scheduleWithFixedDelay(this::poll,0,15,TimeUnit.SECONDS);
  return START_NOT_STICKY;
 }
 Notification notice(String text,boolean alert){
  int f=PendingIntent.FLAG_IMMUTABLE|PendingIntent.FLAG_UPDATE_CURRENT;
  Notification.Builder b=new Notification.Builder(this,alert?"alerts":"walk").setContentTitle("SafeCircle Walk").setContentText(text).setStyle(new Notification.BigTextStyle().bigText(text)).setSmallIcon(android.R.drawable.ic_dialog_map).setVisibility(Notification.VISIBILITY_PRIVATE).setContentIntent(PendingIntent.getActivity(this,0,new Intent(this,Main.class),f)).setOngoing(!alert);
  if(!alert)b.addAction(new Notification.Action.Builder(null,"Stop",PendingIntent.getService(this,1,new Intent(this,Walk.class).setAction("Stop"),f)).build());
  return b.build();
 }
 void show(String msg,boolean alert){if(stopping)return;if(!alert)state=msg;alerts.notify(alert?2:1,notice(msg,alert));}
 void end(String msg){state=msg;stopping=true;stopSelf();}
 public void onLocationChanged(Location l){
  if(stopping||!l.hasAccuracy()||l.getAccuracy()>Math.min(radius/2,60)||Math.abs(System.currentTimeMillis()-l.getTime())>60000)return;
  latest=new Location(l);if(anchor==null){anchor=latest;return;}
  float d=l.distanceTo(anchor);
  if(Math.abs(d-radius)<=l.getAccuracy()+anchor.getAccuracy()||(d>radius)==outside){count=0;return;}
  if(++count<2)return;
  outside=!outside;count=0;
  try{queue.add(new JSONObject().put("op","zone").put("exit",outside).put("at",l.getTime()).put("eventId",UUID.randomUUID().toString()));}catch(Exception ignored){}
 }
 JSONObject send(JSONObject body)throws Exception{
  if(stopping)throw new IOException();
  HttpURLConnection c=(HttpURLConnection)new URL(SITE+"/device").openConnection();
  try{
   c.setInstanceFollowRedirects(false);c.setConnectTimeout(5000);c.setReadTimeout(5000);c.setRequestMethod("POST");c.setDoOutput(true);c.setRequestProperty("content-type","application/json");c.setRequestProperty("x-circle","1");c.setRequestProperty("x-device",token);
   try(OutputStream o=c.getOutputStream()){o.write(body.toString().getBytes("UTF-8"));}
   int status=c.getResponseCode();
   if(status==403||status==401||status==400){end("Connection rejected. Check permissions and pair again.");throw new IOException();}
   if(status!=200)throw new IOException();
   try(BufferedReader r=new BufferedReader(new InputStreamReader(c.getInputStream()))){return new JSONObject(r.readLine());}
  }finally{c.disconnect();}
 }
 void poll(){
  if(System.currentTimeMillis()>=until){end("Session expired");return;}
  try{
   JSONObject result=send(new JSONObject().put("op","read"));
   String event=result.getString("event"),mode=result.getString("mode");
   until=result.getLong("until");
   if(previous!=null&&!event.isEmpty()&&!previous.equals(event))show("New circle alert. Check the dashboard.",true);previous=event;
   while(!queue.isEmpty()){JSONObject item=queue.peek();if(System.currentTimeMillis()-item.getLong("at")<3590000)send(item);queue.remove();}
   Location p=latest;
   if(p==null||Math.abs(System.currentTimeMillis()-p.getTime())>55000){show("Connected • waiting for reliable GPS",false);return;}
   JSONObject b=new JSONObject().put("op","pulse").put("mode",mode).put("battery",getSystemService(BatteryManager.class).getIntProperty(BatteryManager.BATTERY_PROPERTY_CAPACITY));
   boolean coarse="Approximate".equals(mode);
   if(coarse||"Journey".equals(mode))b.put("pos",new JSONObject().put("lat",coarse?Math.round(p.getLatitude()*100)/100.0:p.getLatitude()).put("lng",coarse?Math.round(p.getLongitude()*100)/100.0:p.getLongitude()).put("accuracy",coarse?1000:p.getAccuracy()).put("at",p.getTime()));
   send(b);show("Monitoring "+radius+" m zone • "+mode,false);
  }catch(Exception e){show("Offline or sync failed • alerts may be delayed",false);}
 }
 public void onDestroy(){active=false;if(!stopping)state="Monitoring off";stopping=true;work.shutdownNow();if(gps!=null)gps.removeUpdates(this);super.onDestroy();}
 public void onProviderDisabled(String p){latest=null;}
 public void onProviderEnabled(String p){}
 public void onStatusChanged(String p,int s,Bundle b){}
}
