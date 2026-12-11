    function material(color, extra = {}) {
      return new THREE.MeshStandardMaterial({ color, roughness: 0.85, ...extra });
    }

    function block(parent, width, height, depth, x, y, z, mat) {
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(width, height, depth), mat);
      mesh.position.set(x, y, z);
      parent.add(mesh);
      return mesh;
    }

    // 从照片提炼三重飞檐：每层用四圈轮廓放样，边角上翘，非精确古建构造。
    function addCurvedRoof(parent, width, depth, y, height, mat) {
      const ringScale = [1, 0.84, 0.5, 0.06];
      const ringHeight = [0.09, 0, height * 0.48, height];
      const segments = 16;
      const ringCount = segments * 4;
      const vertices = [], triangles = [], ribs = [];
      for (let ring = 0; ring < ringScale.length; ring++) {
        for (let index = 0; index < ringCount; index++) {
          const side = Math.floor(index / segments), t = index % segments / segments;
          const square = [[-1 + 2*t, -1],[1, -1 + 2*t],[1 - 2*t, 1],[-1, 1 - 2*t]][side];
          const cornerLift = Math.pow(Math.abs(square[0] * square[1]), 5) * 0.28 * (1 - ring / 3);
          vertices.push(square[0]*width/2*ringScale[ring], y+ringHeight[ring]+cornerLift, square[1]*depth/2*ringScale[ring]);
          if (ring < 3) {
            const a=ring*ringCount+index, b=ring*ringCount+(index+1)%ringCount;
            const c=a+ringCount, d=b+ringCount;
            triangles.push(a,c,b,b,c,d);
          }
        }
      }
      const geometry = new THREE.BufferGeometry();
      geometry.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
      geometry.setIndex(triangles); geometry.computeVertexNormals();
      const roof = new THREE.Mesh(geometry,mat); roof.name='curved-roof'; parent.add(roof);
      // 稀疏瓦垄与檐口线，使近看仍有屋顶结构。
      for(let r=0;r<3;r++) for(let i=0;i<ringCount;i++) {
        for(const index of [r*ringCount+i,(r+1)*ringCount+i])
          ribs.push(vertices[index*3],vertices[index*3+1]+0.012,vertices[index*3+2]);
      }
      for(let i=0;i<ringCount;i++) for(const index of [i,(i+1)%ringCount])
        ribs.push(vertices[index*3],vertices[index*3+1]+0.014,vertices[index*3+2]);
      const lineGeometry=new THREE.BufferGeometry();
      lineGeometry.setAttribute('position',new THREE.Float32BufferAttribute(ribs,3));
      parent.add(new THREE.LineSegments(lineGeometry,new THREE.LineBasicMaterial({color:0x9bada6,transparent:true,opacity:0.55})));
      return roof;
    }

    function createParkWalker(shirtColor) {
      const group=new THREE.Group(),shirt=material(shirtColor),skin=material(0xe7c29b),pants=material(0x304050),shoe=material(0x272b2b);
      block(group,0.36,0.5,0.2,0,1.05,0,shirt);
      const head=new THREE.Mesh(new THREE.SphereGeometry(0.15,10,8),skin);head.position.y=1.45;group.add(head);
      function limb(x,y,length,width,mat) {
        const pivot=new THREE.Group();pivot.position.set(x,y,0);group.add(pivot);
        block(pivot,width,length,width,0,-length/2,0,mat);return pivot;
      }
      const leftLeg=limb(-0.1,0.8,0.72,0.1,pants),rightLeg=limb(0.1,0.8,0.72,0.1,pants);
      for(const leg of [leftLeg,rightLeg]) block(leg,0.12,0.08,0.2,0,-0.76,0.04,shoe);
      const leftArm=limb(-0.23,1.25,0.43,0.085,shirt),rightArm=limb(0.23,1.25,0.43,0.085,shirt);
      for(const arm of [leftArm,rightArm]) block(arm,0.075,0.07,0.075,0,-0.46,0,skin);
      return {group,leftLeg,rightLeg,leftArm,rightArm};
    }

    function createParkBird() {
      const group=new THREE.Group(),white=material(0xf4f0df),orange=material(0xd77829),black=material(0x252a2e);
      const body=new THREE.Mesh(new THREE.SphereGeometry(1,12,8),white);body.scale.set(0.23,0.14,0.37);body.position.y=0.09;group.add(body);
      const curve=new THREE.CatmullRomCurve3([new THREE.Vector3(0,0.13,0.16),new THREE.Vector3(0,0.3,0.24),new THREE.Vector3(0,0.45,0.16),new THREE.Vector3(0,0.62,0.39)]);
      group.add(new THREE.Mesh(new THREE.TubeGeometry(curve,18,0.035,6,false),white));
      const head=new THREE.Mesh(new THREE.SphereGeometry(0.07,10,8),white);head.position.set(0,0.62,0.41);group.add(head);
      const beak=new THREE.Mesh(new THREE.ConeGeometry(0.025,0.15,6),orange);beak.rotation.x=Math.PI/2;beak.position.set(0,0.6,0.53);group.add(beak);
      for(const side of [-1,1]) {const eye=new THREE.Mesh(new THREE.SphereGeometry(0.012,6,4),black);eye.position.set(side*0.05,0.64,0.45);group.add(eye);}
      const wings=[];
      for(const side of [-1,1]) {
        const pivot=new THREE.Group();pivot.position.set(side*0.15,0.15,-0.02);group.add(pivot);
        const wing=new THREE.Mesh(new THREE.SphereGeometry(1,10,6),white);wing.scale.set(0.12,0.025,0.27);wing.position.x=side*0.07;pivot.add(wing);wings.push(pivot);
      }
      return {group,wings};
    }

    function addPavilionArchitecture() {
      const group=scene.getObjectByName('deyue-pavilion');
      const floor=parkLayout.pavilion.baseTop-parkLayout.pavilion.baseBottom;
      const red=material(0xa53e31), jade=material(0x287c78), gold=material(0xcaa75b);
      const dark=material(0x333f3c,{side:THREE.DoubleSide}), cream=material(0xe2d7bd);
      // 下层开放廊柱、上层楼身，均为父组局部坐标。
      for(const x of [-1.28,1.28]) for(const z of [-1.15,0,1.15]) {
        const column=new THREE.Mesh(new THREE.CylinderGeometry(0.065,0.085,2.28,10),red);
        column.position.set(x,floor+1.14,z); group.add(column);
        block(group,0.18,0.12,0.18,x,floor+0.06,z,cream);
      }
      block(group,1.45,1.9,1.5,0,floor+0.95,0,jade);
      const tiers=[{w:4.15,d:3.85,y:floor+2.25,h:0.78},{w:3.05,d:2.85,y:floor+4.55,h:0.75},{w:2.18,d:2.05,y:floor+6.75,h:0.82}];
      tiers.forEach((tier,index)=>{
        if(index>0) {
          const bottom=tiers[index-1].y+0.58, top=tier.y;
          const wallWidth=index===1?2.05:1.42, wallDepth=index===1?1.85:1.3;
          block(group,wallWidth,top-bottom,wallDepth,0,(bottom+top)/2,0,jade);
          for(const side of [-1,1]) {
            block(group,wallWidth+0.08,0.08,0.07,0,top-0.12,side*(wallDepth/2+0.02),gold);
            for(let n=-2;n<=2;n++) {
              block(group,0.1,(top-bottom)*0.75,0.05,n*wallWidth/5,(bottom+top)/2,side*(wallDepth/2+0.035),cream);
            }
          }
          for(const x of [-1,1]) for(const z of [-1,1])
            block(group,0.075,top-bottom,0.075,x*wallWidth/2,(bottom+top)/2,z*wallDepth/2,red);
        }
        block(group,tier.w*0.72,0.14,tier.d*0.72,0,tier.y-0.03,0,jade);
        addCurvedRoof(group,tier.w,tier.d,tier.y,tier.h,dark);
      });
      const roofTop=tiers[2].y+tiers[2].h;
      const finial=new THREE.Mesh(new THREE.ConeGeometry(0.075,0.55,10),gold);
      finial.position.set(0,roofTop+0.24,0); group.add(finial);
      for(let n=0;n<3;n++) {
        const bead=new THREE.Mesh(new THREE.SphereGeometry(0.09-n*0.015,10,8),gold);
        bead.position.set(0,roofTop+n*0.14,0); group.add(bead);
      }
      // 圆形窗饰是照片中的显著细节，不使用外部贴图。
      for(const z of [-0.765,0.765]) {
        const disc=new THREE.Mesh(new THREE.CircleGeometry(0.36,32),cream);
        disc.position.set(0,floor+1.22,z); if(z<0) disc.rotation.y=Math.PI;
        group.add(disc);
      }
      const canvas=document.createElement('canvas'); canvas.width=512; canvas.height=160;
      const context=canvas.getContext('2d'); context.fillStyle='#183b39';context.fillRect(0,0,512,160);
      context.strokeStyle='#ceb57a';context.lineWidth=10;context.strokeRect(7,7,498,146);
      context.fillStyle='#ead8a0';context.font='bold 98px serif';context.textAlign='center';context.textBaseline='middle';context.fillText('得月楼',256,86);
      const texture=new THREE.CanvasTexture(canvas);texture.encoding=THREE.sRGBEncoding;
      const sign=new THREE.Mesh(new THREE.PlaneGeometry(1.05,0.33),new THREE.MeshBasicMaterial({map:texture}));
      sign.position.set(0,floor+2.02,1.25); group.add(sign);
    }
